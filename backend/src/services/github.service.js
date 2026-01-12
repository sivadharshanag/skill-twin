import axios from 'axios';

const GITHUB_API_BASE = 'https://api.github.com';

class GitHubService {
  getHeaders() {
    const token = process.env.GITHUB_TOKEN;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  async getUserProfile(username) {
    try {
      console.log(`📡 Fetching GitHub user: ${username}`);
      const response = await axios.get(`${GITHUB_API_BASE}/users/${username}`, {
        headers: this.getHeaders(),
        timeout: 10000,
      });
      console.log(`✅ GitHub user fetched: ${response.data.login}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error(`GitHub user '${username}' not found`);
      }
      if (error.response?.status === 403) {
        throw new Error('GitHub API rate limit exceeded');
      }
      throw new Error('Failed to fetch GitHub profile');
    }
  }

  async getUserRepos(username, maxRepos = 100) {
    try {
      const response = await axios.get(`${GITHUB_API_BASE}/users/${username}/repos`, {
        headers: this.getHeaders(),
        params: { sort: 'updated', per_page: maxRepos },
      });
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch GitHub repositories');
    }
  }

  async getUserActivity(username) {
    try {
      const response = await axios.get(`${GITHUB_API_BASE}/users/${username}/events/public`, {
        headers: this.getHeaders(),
        params: { per_page: 100 },
      });
      return response.data;
    } catch (error) {
      throw new Error('Failed to fetch GitHub activity');
    }
  }

  async analyzeGitHubProfile(username) {
    try {
      console.log(`🔬 Starting GitHub analysis for: ${username}`);
      
      const [profile, repos, activity] = await Promise.all([
        this.getUserProfile(username),
        this.getUserRepos(username),
        this.getUserActivity(username),
      ]);

      console.log(`📊 Data fetched: ${repos.length} repos, ${activity.length} events`);

      // Calculate account age
      const accountAge = Math.floor(
        (Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24)
      );

      // Analyze languages
      const languageCounts = {};
      repos.forEach((repo) => {
        if (repo.language) {
          languageCounts[repo.language] = (languageCounts[repo.language] || 0) + 1;
        }
      });

      const topLanguages = Object.entries(languageCounts)
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Analyze recent activity (10 days)
      const tenDaysAgo = new Date();
      tenDaysAgo.setDate(tenDaysAgo.getDate() - 10);
      const recentActivity = activity.filter(
        (event) => new Date(event.created_at) > tenDaysAgo
      );

      const pushEvents = recentActivity.filter((event) => event.type === 'PushEvent');
      const totalCommits = pushEvents.reduce((sum, event) => {
        return sum + (event.payload?.commits?.length || event.payload?.size || 0);
      }, 0);

      // Top repositories
      const topRepositories = repos
        .sort((a, b) => b.stargazers_count - a.stargazers_count)
        .slice(0, 5)
        .map((repo) => ({
          name: repo.name,
          language: repo.language || 'Unknown',
          stars: repo.stargazers_count,
          description: repo.description || '',
          url: repo.html_url,
        }));

      // Calculate activity score (0-100)
      let activityScore = 0;
      if (repos.length > 0) activityScore += 20;
      if (repos.length >= 5) activityScore += 10;
      if (repos.length >= 10) activityScore += 10;
      if (totalCommits > 0) activityScore += 15;
      if (totalCommits >= 5) activityScore += 10;
      if (totalCommits >= 10) activityScore += 10;
      if (profile.followers >= 5) activityScore += 10;
      if (profile.followers >= 20) activityScore += 10;
      const maxStars = Math.max(...repos.map(r => r.stargazers_count), 0);
      if (maxStars >= 5) activityScore += 5;

      // Calculate overall score
      const repoScore = Math.min((repos.length / 20) * 30, 30);
      const commitScore = Math.min((totalCommits / 50) * 30, 30);
      const followerScore = Math.min((profile.followers / 50) * 20, 20);
      const starScore = Math.min((maxStars / 100) * 20, 20);
      const overallScore = Math.round(repoScore + commitScore + followerScore + starScore);

      return {
        username: profile.login,
        profileData: {
          name: profile.name || profile.login,
          bio: profile.bio || '',
          publicRepos: profile.public_repos,
          followers: profile.followers,
          accountAge,
          avatarUrl: profile.avatar_url,
          url: profile.html_url,
        },
        activityScore,
        topLanguages,
        recentActivity: {
          totalEvents: recentActivity.length,
          commitCount: totalCommits,
          lastActiveDate: activity[0]?.created_at || profile.updated_at,
        },
        topRepositories,
        insights: this.generateInsights(profile, repos, totalCommits, topLanguages),
        overallScore,
      };
    } catch (error) {
      console.error('GitHub analysis error:', error);
      throw error;
    }
  }

  generateInsights(profile, repos, commits, topLanguages) {
    const insights = [];
    
    if (repos.length >= 10) {
      insights.push(`Strong portfolio with ${repos.length} public repositories`);
    } else if (repos.length >= 5) {
      insights.push(`Growing portfolio with ${repos.length} repositories`);
    } else if (repos.length > 0) {
      insights.push(`Building portfolio (${repos.length} repositories so far)`);
    }

    if (commits >= 10) {
      insights.push(`Active contributor with ${commits} commits in the last 10 days`);
    } else if (commits > 0) {
      insights.push(`Recent activity: ${commits} commits in the last 10 days`);
    }

    if (profile.followers >= 20) {
      insights.push(`Well-connected developer (${profile.followers} followers)`);
    }

    if (topLanguages.length > 0) {
      const topLang = topLanguages[0].language;
      insights.push(`Primary expertise in ${topLang}`);
    }

    if (topLanguages.length >= 3) {
      insights.push(`Versatile across ${topLanguages.length} programming languages`);
    }

    return insights;
  }
}

export default new GitHubService();
