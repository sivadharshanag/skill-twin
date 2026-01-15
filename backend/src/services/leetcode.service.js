import axios from 'axios';

/**
 * LeetCode Integration Service
 * Uses LeetCode's GraphQL API to fetch user stats and problem history
 */

const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql';

class LeetCodeService {
  /**
   * Get user public profile
   */
  async getUserProfile(username) {
    try {
      const query = `
        query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            username
            profile {
              realName
              aboutMe
              userAvatar
              reputation
              ranking
            }
            submitStats {
              acSubmissionNum {
                difficulty
                count
              }
            }
          }
        }
      `;

      const response = await axios.post(
        LEETCODE_GRAPHQL_URL,
        {
          query,
          variables: { username },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Referer': 'https://leetcode.com',
          },
        }
      );

      if (!response.data.data.matchedUser) {
        throw new Error(`LeetCode user '${username}' not found`);
      }

      const user = response.data.data.matchedUser;
      const stats = user.submitStats.acSubmissionNum;

      return {
        username: user.username,
        realName: user.profile.realName,
        avatar: user.profile.userAvatar,
        aboutMe: user.profile.aboutMe,
        reputation: user.profile.reputation,
        ranking: user.profile.ranking,
        problemsSolved: {
          all: stats.find(s => s.difficulty === 'All')?.count || 0,
          easy: stats.find(s => s.difficulty === 'Easy')?.count || 0,
          medium: stats.find(s => s.difficulty === 'Medium')?.count || 0,
          hard: stats.find(s => s.difficulty === 'Hard')?.count || 0,
        },
      };
    } catch (error) {
      console.error('Error fetching LeetCode profile:', error.response?.data || error.message);
      throw new Error('Failed to fetch LeetCode profile');
    }
  }

  /**
   * Get user submission calendar (last 365 days)
   */
  async getSubmissionCalendar(username) {
    try {
      const query = `
        query getUserCalendar($username: String!) {
          matchedUser(username: $username) {
            userCalendar {
              submissionCalendar
              streak
            }
          }
        }
      `;

      const response = await axios.post(
        LEETCODE_GRAPHQL_URL,
        {
          query,
          variables: { username },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Referer': 'https://leetcode.com',
          },
        }
      );

      if (!response.data.data.matchedUser) {
        throw new Error(`LeetCode user '${username}' not found`);
      }

      const calendar = response.data.data.matchedUser.userCalendar;
      
      // Parse submission calendar (comes as JSON string)
      const submissions = calendar.submissionCalendar ? 
        JSON.parse(calendar.submissionCalendar) : {};
      
      // Convert to array format matching GitHub structure
      const contributions = Object.entries(submissions).map(([timestamp, count]) => ({
        date: new Date(parseInt(timestamp) * 1000).toISOString().split('T')[0],
        count: parseInt(count),
      })).sort((a, b) => new Date(a.date) - new Date(b.date));

      // Calculate streaks
      let currentStreak = 0;
      let longestStreak = 0;
      let tempStreak = 0;
      const today = new Date().toISOString().split('T')[0];
      
      const sortedDays = [...contributions].reverse();
      let streakActive = true;
      
      for (const day of sortedDays) {
        if (day.count > 0) {
          tempStreak++;
          if (streakActive) {
            currentStreak = tempStreak;
          }
          longestStreak = Math.max(longestStreak, tempStreak);
        } else {
          if (day.date < today) {
            streakActive = false;
          }
          tempStreak = 0;
        }
      }

      const totalSubmissions = contributions.reduce((sum, day) => sum + day.count, 0);

      return {
        contributions,
        totalSubmissions,
        currentStreak,
        longestStreak,
        streak: calendar.streak || 0,
      };
    } catch (error) {
      console.error('Error fetching LeetCode calendar:', error.response?.data || error.message);
      throw new Error('Failed to fetch LeetCode submission calendar');
    }
  }

  /**
   * Get user contest ranking
   */
  async getContestRanking(username) {
    try {
      const query = `
        query getUserContest($username: String!) {
          userContestRanking(username: $username) {
            rating
            globalRanking
            totalParticipants
            topPercentage
            attendedContestsCount
          }
        }
      `;

      const response = await axios.post(
        LEETCODE_GRAPHQL_URL,
        {
          query,
          variables: { username },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Referer': 'https://leetcode.com',
          },
        }
      );

      const ranking = response.data.data.userContestRanking;
      
      return ranking ? {
        rating: Math.round(ranking.rating || 0),
        globalRanking: ranking.globalRanking || 0,
        totalParticipants: ranking.totalParticipants || 0,
        topPercentage: ranking.topPercentage || 0,
        contestsAttended: ranking.attendedContestsCount || 0,
      } : null;
    } catch (error) {
      console.error('Error fetching LeetCode contest ranking:', error.response?.data || error.message);
      // Contest ranking might not exist for all users
      return null;
    }
  }

  /**
   * Get complete LeetCode data for a user
   */
  async getCompleteData(username) {
    try {
      const [profile, calendar, contest] = await Promise.all([
        this.getUserProfile(username),
        this.getSubmissionCalendar(username),
        this.getContestRanking(username),
      ]);

      return {
        profile,
        calendar,
        contest,
        lastSynced: new Date(),
      };
    } catch (error) {
      console.error('Error getting complete LeetCode data:', error);
      throw error;
    }
  }

  /**
   * Calculate LeetCode score (0-100)
   */
  calculateScore(leetcodeData) {
    const { profile, calendar, contest } = leetcodeData;
    
    let score = 0;
    
    // Problems solved (max 40 points)
    const totalSolved = profile.problemsSolved.all;
    score += Math.min(40, (totalSolved / 500) * 40);
    
    // Difficulty distribution bonus (max 20 points)
    if (profile.problemsSolved.hard > 0) score += 10;
    if (profile.problemsSolved.medium >= 20) score += 5;
    if (profile.problemsSolved.easy >= 50) score += 5;
    
    // Streak bonus (max 20 points)
    if (calendar.currentStreak > 0) score += Math.min(20, calendar.currentStreak * 2);
    
    // Contest participation (max 20 points)
    if (contest) {
      score += Math.min(10, (contest.contestsAttended / 10) * 10);
      if (contest.rating > 1500) score += 5;
      if (contest.topPercentage < 50) score += 5;
    }
    
    return Math.round(score);
  }

  /**
   * Extract skills from LeetCode data
   */
  extractSkills(leetcodeData) {
    const { profile } = leetcodeData;
    const skills = [];
    
    // Base algorithm skill
    skills.push({
      name: 'Data Structures & Algorithms',
      category: 'algorithms',
      proficiency: Math.min(100, Math.round((profile.problemsSolved.all / 500) * 100)),
      source: 'leetcode',
    });
    
    // Problem-solving based on difficulty
    if (profile.problemsSolved.easy >= 20) {
      skills.push({
        name: 'Problem Solving',
        category: 'algorithms',
        proficiency: 60,
        source: 'leetcode',
      });
    }
    
    if (profile.problemsSolved.medium >= 10) {
      skills.push({
        name: 'Algorithm Design',
        category: 'algorithms',
        proficiency: 70,
        source: 'leetcode',
      });
    }
    
    if (profile.problemsSolved.hard >= 5) {
      skills.push({
        name: 'Advanced Algorithms',
        category: 'algorithms',
        proficiency: 85,
        source: 'leetcode',
      });
    }
    
    return skills;
  }
}

export default new LeetCodeService();
