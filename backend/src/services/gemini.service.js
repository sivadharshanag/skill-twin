import { GoogleGenerativeAI } from '@google/generative-ai';

class GeminiService {
  constructor() {
    this.apiKeys = null;
    this.currentKeyIndex = 0;
    this.genAI = null;
  }

  initializeClient() {
    // Lazy load API keys on first use
    if (this.apiKeys === null) {
      this.apiKeys = [
        process.env.GEMINI_API_KEY,
        process.env.GEMINI_API_KEY_2,
        process.env.GEMINI_API_KEY_3,
      ].filter(Boolean);
      
      if (this.apiKeys.length === 0) {
        console.warn('ΓÜá∩╕Å No Gemini API keys configured');
        return false;
      }
    }
    
    this.genAI = new GoogleGenerativeAI(this.apiKeys[this.currentKeyIndex]);
    return true;
  }

  rotateKey() {
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    this.genAI = new GoogleGenerativeAI(this.apiKeys[this.currentKeyIndex]);
    console.log(`≡ƒöä Rotated to API key ${this.currentKeyIndex + 1}`);
  }

  async executeWithFallback(operation) {
    if (!this.initializeClient()) {
      throw new Error('No Gemini API keys configured');
    }

    let lastError;
    for (let i = 0; i < this.apiKeys.length; i++) {
      try {
        return await operation(this.genAI);
      } catch (error) {
        console.error(`Γ¥î API key ${this.currentKeyIndex + 1} failed:`, error.message);
        lastError = error;
        if (i < this.apiKeys.length - 1) {
          this.rotateKey();
        }
      }
    }
    throw lastError;
  }

  async generateSkillInsights(skills, readinessScore, weakestSkill, strongestSkill) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });

        // Calculate additional context
        const strongSkills = skills.filter(s => s.status === 'strong').length;
        const weakSkills = skills.filter(s => s.status === 'weak').length;
        const developingSkills = skills.filter(s => s.status === 'developing').length;
        const avgConfidence = skills.reduce((sum, s) => sum + (s.confidence || 50), 0) / skills.length;
        const avgStability = skills.reduce((sum, s) => sum + (s.stability || 50), 0) / skills.length;
        
        const prompt = `You are a Skill Twin AI - an expert career coach analyzing a student's technical profile for internship/interview readiness.

## COMPLETE SKILL PROFILE:
**Readiness Score:** ${readinessScore}% ${readinessScore >= 70 ? '(Interview Ready! ✅)' : readinessScore >= 50 ? '(Developing 📈)' : '(Needs Work ⚠️)'}
**Total Skills:** ${skills.length} tracked
**Status Distribution:** ${strongSkills} strong, ${developingSkills} developing, ${weakSkills} weak
**Average Confidence:** ${Math.round(avgConfidence)}% (pressure handling)
**Average Stability:** ${Math.round(avgStability)}% (consistency)

**Top Skill:** ${strongestSkill?.name || 'N/A'} - ${strongestSkill?.mastery || 0}% mastery, ${strongestSkill?.confidence || 0}% confidence
**Weakest Skill:** ${weakestSkill?.name || 'N/A'} - ${weakestSkill?.mastery || 0}% mastery, ${weakestSkill?.confidence || 0}% confidence

## DETAILED SKILL BREAKDOWN:
${skills.slice(0, 10).map(s => `• ${s.name}: ${s.mastery}% mastery, ${s.confidence}% confidence, ${s.stability}% stability (${s.status})`).join('\n')}
${skills.length > 10 ? `\n... and ${skills.length - 10} more skills` : ''}

## YOUR TASK:
Generate a highly personalized, data-driven insight that addresses their SPECIFIC situation. Don't be generic.

**If readiness >= 70%:** Celebrate their achievement, mention specific strong skills, suggest advanced practice or interview prep
**If readiness 50-69%:** Acknowledge progress, identify the 1-2 critical skills holding them back, give timeline to reach 70%
**If readiness < 50%:** Be honest but encouraging, identify clear focus areas, provide step-by-step plan

**Structure your response as JSON:**
{
  "observation": "One clear, specific sentence about their current state (use exact numbers and skill names)",
  "impact": "One sentence on how this affects their interview/job prospects (be specific about what they CAN and CAN'T do yet)",
  "advice": "One actionable sentence with SPECIFIC next steps (which skills, how many sessions, timeline)"
}

**Quality Standards:**
- Use their ACTUAL skill names and numbers (e.g., "Your React mastery at 45% is below the 60% threshold most teams expect")
- Reference specific metrics (e.g., "Your 3-day practice streak shows commitment, but weak stability (${Math.round(avgStability)}%) suggests inconsistent performance")
- Give concrete timelines (e.g., "Focus on ${weakestSkill?.name} with 3 sessions this week to reach 60% mastery")
- Avoid generic phrases like "keep practicing" - be SPECIFIC

Return ONLY the JSON object, no other text.`;

        const result = await model.generateContent(prompt);
        const response = result.response.text();
        
        // Try to parse JSON response
        try {
          const jsonMatch = response.match(/\{[\s\S]*?\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
              observation: parsed.observation || response.split('\n')[0],
              impact: parsed.impact || response.split('\n')[1] || "This affects your interview readiness.",
              advice: parsed.advice || response.split('\n')[2] || `Focus on ${weakestSkill?.name || 'weak areas'} to improve.`
            };
          }
        } catch (parseError) {
          console.log('⚠️ Failed to parse JSON, using text fallback');
        }
        
        // Fallback: Parse as plain text
        const lines = response.split('\n').filter(l => l.trim());
        return {
          observation: lines[0] || response.substring(0, 200),
          impact: lines[1] || "This affects your competitiveness in technical interviews.",
          advice: lines[2] || `Focus on ${weakestSkill?.name || 'weak areas'} to improve your profile.`
        };
      });
    } catch (error) {
      console.error('Gemini API error:', error);
      // Enhanced context-aware fallback
      const strongSkills = skills.filter(s => s.status === 'strong').length;
      const weakSkills = skills.filter(s => s.status === 'weak').length;
      
      return {
        observation: `Your profile shows ${readinessScore >= 70 ? 'strong' : readinessScore >= 50 ? 'developing' : 'emerging'} technical skills at ${readinessScore}% readiness with ${strongSkills} strong skill${strongSkills !== 1 ? 's' : ''}.`,
        impact: `${weakSkills > 0 ? `However, ${weakSkills} weak skill${weakSkills !== 1 ? 's' : ''} (especially ${weakestSkill?.name}) ${weakSkills === 1 ? 'needs' : 'need'} improvement to meet industry standards.` : 'You\'re competitive for most entry-level technical roles!'}`,
        advice: `${weakestSkill ? `Dedicate 3 focused sessions this week to ${weakestSkill.name} to boost mastery from ${Math.round(weakestSkill.mastery)}% to 60%+.` : 'Continue deepening your strongest skills through advanced projects.'}`
      };
    }
  }

  async generatePersonalizedRoadmap(skills, targetWeeks = 4) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });

        const weakSkills = skills.filter(s => s.status === 'weak' || s.status === 'developing');
        
        const prompt = `You are an AI learning path generator. Create a ${targetWeeks}-week personalized roadmap for a student.

## Current Skill Gaps:
${weakSkills.map(s => `- ${s.name}: ${s.mastery}% mastery, ${s.confidence}% confidence`).join('\n')}

Generate a week-by-week roadmap with:
- Each week focuses on 1-2 skills
- 3-4 specific, actionable tasks per week
- Estimated hours (realistic: 5-15 hours/week)
- Progressive difficulty

Return ONLY a JSON array:
[
  {
    "weekNumber": 1,
    "title": "Fundamentals of X",
    "focus": "Master basics",
    "skills": ["skill1"],
    "estimatedHours": 10,
    "tasks": [
      { "title": "Task 1", "description": "Details", "estimatedHours": 3 },
      ...
    ]
  },
  ...
]`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        // Extract JSON from response
        const jsonMatch = text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        
        // Fallback structure
        return this.generateFallbackRoadmap(weakSkills, targetWeeks);
      });
    } catch (error) {
      console.error('Gemini roadmap generation error:', error);
      return this.generateFallbackRoadmap(skills.filter(s => s.status !== 'strong'), targetWeeks);
    }
  }

  generateFallbackRoadmap(weakSkills, weeks) {
    const roadmap = [];
    const skillsPerWeek = Math.ceil(weakSkills.length / weeks);
    
    for (let i = 0; i < weeks; i++) {
      const weekSkills = weakSkills.slice(i * skillsPerWeek, (i + 1) * skillsPerWeek);
      if (weekSkills.length === 0) break;

      roadmap.push({
        weekNumber: i + 1,
        title: `Week ${i + 1}: ${weekSkills.map(s => s.name).join(' & ')}`,
        focus: `Build foundation in ${weekSkills[0].name}`,
        skills: weekSkills.map(s => s.name),
        estimatedHours: 10,
        tasks: [
          {
            title: `Study ${weekSkills[0].name} fundamentals`,
            description: `Complete online tutorials and documentation`,
            estimatedHours: 4
          },
          {
            title: `Practice ${weekSkills[0].name} exercises`,
            description: `Solve 10+ coding problems`,
            estimatedHours: 4
          },
          {
            title: `Build mini project`,
            description: `Apply concepts in a real project`,
            estimatedHours: 2
          }
        ]
      });
    }
    
    return roadmap;
  }
  async generateRoadmap(targetRole, currentSkills, durationWeeks = 4) {
    try {
      return await this.executeWithFallback(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        
        const skillList = currentSkills.map(s => `${s.name} (${s.mastery}%)`).join(', ');
        
        const prompt = `Create a ${durationWeeks}-week learning roadmap for a ${targetRole}.
User's current skills: ${skillList}.

Focus on addressing weak areas and building necessary skills for the target role.
Return ONLY valid JSON in this exact format, no markdown:
{
  "weeks": [
    {
      "weekNumber": 1,
      "focus": "Theme of the week",
      "tasks": [
        {
          "title": "Task title",
          "reason": "Why this task is important given user's role/skills",
          "duration": "2h",
          "type": "mandatory",
          "skillName": "Related Skill Name"
        }
      ]
    }
  ],
  "aiAnalysis": {
    "observation": "Brief observation about user's current status",
    "impact": "Predicted impact of this roadmap"
  }
}`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        throw new Error('Failed to parse AI response');
      });
    } catch (error) {
      console.error('Roadmap generation error:', error);
      throw error; 
    }
  }
  async analyzeCodingSession(code, language, problemDescription) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });

        const prompt = `Analyze this ${language} code solution:

## Problem:
${problemDescription}

## Code:
\`\`\`${language}
${code}
\`\`\`

Provide:
1. Code quality score (0-100)
2. 2-3 strengths
3. 2-3 areas to improve
4. Time complexity
5. Space complexity

Format as JSON:
{
  "score": 85,
  "strengths": ["..."],
  "improvements": ["..."],
  "timeComplexity": "O(n)",
  "spaceComplexity": "O(1)"
}`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
        
        return {
          score: 75,
          strengths: ["Code is functional"],
          improvements: ["Consider edge cases", "Add comments"],
          timeComplexity: "O(n)",
          spaceComplexity: "O(1)"
        };
      });
    } catch (error) {
      console.error('Code analysis error:', error);
      return {
        score: 70,
        strengths: ["Solution works correctly"],
        improvements: ["Add error handling", "Optimize performance"],
        timeComplexity: "Unknown",
        spaceComplexity: "Unknown"
      };
    }
  }

  /**
   * Analyze resume text and extract skills, experience, education
   * @param {string} resumeText - The text content of the resume
   * @returns {Object} Structured analysis with skills, projects, education
   */
  async analyzeResume(resumeText) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });

        const prompt = `Analyze this resume and extract ALL possible information. Return ONLY valid JSON, no markdown formatting.

Resume Text:
"""
${resumeText}
"""

Extract and return JSON in this exact format:
{
  "bio": "Professional summary, objective, or about section (2-3 sentences)",
  "location": "City, State/Country (e.g., 'Salem, Tamil Nadu' or 'Bangalore, India')",
  "email": "email@example.com",
  "phone": "phone number",
  "linkedinUrl": "https://linkedin.com/in/username",
  "githubUsername": "github-username-only (extract from github.com/username or just username)",
  "leetcodeUsername": "leetcode-username-only (extract from leetcode.com/username or just username)",
  "portfolioUrl": "personal website or portfolio URL",
  "skills": [
    {
      "name": "Skill Name",
      "category": "frontend|backend|algorithms|devops|mobile|database|cloud|other",
      "proficiency": 0-100 (estimate based on experience, projects, and context),
      "yearsExperience": number (0 if not clear)
    }
  ],
  "projects": [
    {
      "name": "Project Name",
      "description": "Brief description",
      "techStack": ["Technology 1", "Technology 2"]
    }
  ],
  "experiences": [
    {
      "company": "Company Name",
      "role": "Job Title",
      "startDate": "YYYY-MM or approximate",
      "endDate": "YYYY-MM or Present",
      "current": true/false,
      "description": "Brief description of responsibilities"
    }
  ],
  "education": {
    "degree": "Degree name or empty string",
    "university": "University name or empty string",
    "year": graduation year or 0,
    "major": "Major/Field of study or empty string"
  },
  "certifications": [
    {
      "name": "Certification name",
      "issuer": "Issuing organization (e.g., AWS, Google, Coursera)",
      "issueDate": "YYYY-MM or empty string",
      "expiryDate": "YYYY-MM or empty string",
      "credentialId": "ID or empty string",
      "credentialUrl": "URL or empty string"
    }
  ],
  "totalYearsExperience": number (total professional experience in years)
}

Guidelines:
- Extract professional summary/bio from top section (Summary, Objective, About, Profile section)
- Extract location from contact info (City, State format preferred)
- Extract email, phone number from contact section
- Extract LinkedIn URL and convert to full URL format if just username provided
- Extract GitHub username ONLY (no full URL) - look for github.com/username or "GitHub: username"
- Extract LeetCode username ONLY (no full URL) - look for leetcode.com/username or "LeetCode: username"
- Extract portfolio/personal website URL (any non-LinkedIn/GitHub URL in contact section)
- Extract ALL technical skills (programming languages, frameworks, tools, cloud platforms, databases)
- Proficiency estimation:
  * 80-100: Multiple years of experience, led projects, expert-level keywords
  * 60-79: 1-2 years experience, multiple projects using the skill
  * 40-59: Some projects or coursework, basic to intermediate level
  * 20-39: Mentioned briefly, beginner level, or recently learned
- Categorize skills: React/Vue/Angular=frontend, Node/Django/Spring=backend, AWS/Azure/Docker=cloud/devops
- Extract ALL projects with tech stack
- Extract ALL work experiences with company names, roles, dates
- Extract ALL certifications with issuer and dates
- Be generous with proficiency for students with strong project work
- For missing fields, use empty string "" for text fields, empty array [] for lists, 0 for numbers

Return ONLY the JSON object, no other text.`;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        console.log('≡ƒô¥ Raw Gemini Response (first 2000 chars):', text.substring(0, 2000));
        
        // Remove markdown code blocks if present
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        
        let analysis;
        try {
          analysis = JSON.parse(text);
        } catch (parseError) {
          console.error('Γ¥î JSON Parse Error:', parseError.message);
          console.log('≡ƒôä Text that failed to parse:', text.substring(0, 500));
          throw parseError;
        }
        
        console.log('≡ƒôè Parsed Analysis - Projects:', analysis.projects?.length || 0);
        console.log('≡ƒôè Parsed Analysis - Experiences:', analysis.experiences?.length || 0);
        console.log('≡ƒôè Parsed Analysis - Education:', analysis.education?.degree || 'None');
        
        // Validate and clean up the response
        if (!analysis.skills || !Array.isArray(analysis.skills)) {
          analysis.skills = [];
        }
        
        if (!analysis.projects || !Array.isArray(analysis.projects)) {
          analysis.projects = [];
        }
        
        if (!analysis.experiences || !Array.isArray(analysis.experiences)) {
          analysis.experiences = [];
        }
        
        if (!analysis.certifications || !Array.isArray(analysis.certifications)) {
          analysis.certifications = [];
        }
        
        if (!analysis.education) {
          analysis.education = {
            degree: '',
            university: '',
            year: 0,
            major: ''
          };
        }
        
        if (typeof analysis.totalYearsExperience !== 'number') {
          analysis.totalYearsExperience = 0;
        }

        // Normalize new contact fields
        if (!analysis.bio) analysis.bio = '';
        if (!analysis.location) analysis.location = '';
        if (!analysis.email) analysis.email = '';
        if (!analysis.phone) analysis.phone = '';
        if (!analysis.linkedinUrl) analysis.linkedinUrl = '';
        if (!analysis.githubUsername) analysis.githubUsername = '';
        if (!analysis.leetcodeUsername) analysis.leetcodeUsername = '';
        if (!analysis.portfolioUrl) analysis.portfolioUrl = '';

        // Normalize education fields from resume text
        const resumeLower = resumeText.toLowerCase();

        const degreeMap = [
          { pattern: /\bb\.e\.?\b|bachelor of engineering/gi, value: 'B.E. - Bachelor of Engineering' },
          { pattern: /\bb\.tech\.?\b|bachelor of technology/gi, value: 'B.Tech - Bachelor of Technology' },
          { pattern: /\bb\.sc\.?\b|bachelor of science/gi, value: 'B.Sc - Bachelor of Science' },
          { pattern: /\bm\.e\.?\b|master of engineering/gi, value: 'M.E. - Master of Engineering' },
          { pattern: /\bm\.tech\.?\b|master of technology/gi, value: 'M.Tech - Master of Technology' },
          { pattern: /\bm\.sc\.?\b|master of science/gi, value: 'M.Sc - Master of Science' },
          { pattern: /\bmba\b|master of business administration/gi, value: 'MBA - Master of Business Administration' },
          { pattern: /\bmca\b|master of computer applications/gi, value: 'MCA - Master of Computer Applications' },
          { pattern: /ph\.?d\.?|doctor of philosophy/gi, value: 'Ph.D - Doctor of Philosophy' },
        ];

        const majorList = [
          'Civil Engineering',
          'Mechanical Engineering',
          'Electronics & Communication Engineering',
          'Computer Science & Engineering',
          'Electrical & Electronics Engineering',
          'Electronics & Instrumentation Engineering',
          'Automobile Engineering',
          'Mechatronics Engineering',
          'Computer Science & Design',
          'Chemical Engineering',
          'Information Technology',
          'Food Technology',
          'Artificial Intelligence & Machine Learning',
          'Artificial Intelligence & Data Science'
        ];

        const findMajor = () => {
          for (const major of majorList) {
            const pattern = new RegExp(major.replace(/&/g, '(&|and)').replace(/\s+/g, '\\s+'), 'i');
            if (pattern.test(resumeText)) {
              return major;
            }
          }
          return '';
        };

        if (!analysis.education) {
          analysis.education = { degree: '', university: '', year: 0, major: '' };
        }

        const findEarliestMatch = (patterns) => {
          let best = { index: Number.POSITIVE_INFINITY, value: '' };
          patterns.forEach(entry => {
            const match = resumeText.match(entry.pattern);
            if (match && match.index !== undefined && match.index < best.index) {
              best = { index: match.index, value: entry.value };
            }
          });
          return best.value;
        };

        const detectedDegree = findEarliestMatch(degreeMap);
        if (!analysis.education.degree || /bachelor'?s degree/i.test(analysis.education.degree)) {
          if (detectedDegree) {
            analysis.education.degree = detectedDegree;
          }
        }

        const detectedMajor = findMajor();
        if (!analysis.education.major && detectedMajor) {
          analysis.education.major = detectedMajor;
        }

        if (/kongu engineering college/i.test(resumeText)) {
          analysis.education.university = 'Kongu Engineering College';
        }

        // Handle combined education lines (institution ΓÇö degree in major)
        if (analysis.education.university) {
          const eduLineRegex = new RegExp(`${analysis.education.university}\s*[ΓÇö\-ΓÇô:]\s*(.+)`, 'i');
          const match = resumeText.match(eduLineRegex);
          const tail = match && match[1] ? match[1] : '';

          const detectDegree = (text) => {
            for (const entry of degreeMap) {
              if (entry.pattern.test(text)) {
                return entry.value;
              }
            }
            return '';
          };

          const detectMajor = (text) => {
            for (const major of majorList) {
              const pattern = new RegExp(major.replace(/&/g, '(&|and)').replace(/\s+/g, '\\s+'), 'i');
              if (pattern.test(text)) {
                return major;
              }
            }
            return '';
          };

          const tailDegree = detectDegree(tail || resumeText);
          if (tailDegree) {
            analysis.education.degree = tailDegree;
          }

          if (!analysis.education.major) {
            let detectedMajor = '';
            const inMajor = (tail || resumeText).match(/\bin\s+([A-Za-z&\s]+)$/i);
            if (inMajor && inMajor[1]) {
              detectedMajor = detectMajor(inMajor[1].trim()) || inMajor[1].trim();
            } else {
              detectedMajor = detectMajor(tail || resumeText);
            }
            if (detectedMajor) {
              analysis.education.major = detectedMajor;
            }
          }
        }

        // Clean degree/major from university field if they leaked into it
        if (analysis.education.university) {
          let cleanUniversity = analysis.education.university;
          const separatorMatch = cleanUniversity.match(/^(.*?)\s*[ΓÇö\-ΓÇô:].*$/);
          if (separatorMatch && separatorMatch[1]) {
            cleanUniversity = separatorMatch[1].trim();
          }
          const trailingDegree = cleanUniversity.match(/^(.*?)(b\.?e\.?|b\.?tech\.?|b\.?sc\.?|m\.?e\.?|m\.?tech\.?|m\.?sc\.?|mba|mca|ph\.?d\.?).*$/i);
          if (trailingDegree && trailingDegree[1]) {
            cleanUniversity = trailingDegree[1].trim();
          }
          analysis.education.university = cleanUniversity;
        }

        // If university still contains degree/major, split and normalize
        if (analysis.education.university) {
          const comboMatch = analysis.education.university.match(/^(.+?)\s*[ΓÇö\-ΓÇô:]\s*(.+)$/);
          if (comboMatch && comboMatch[1] && comboMatch[2]) {
            const uniPart = comboMatch[1].trim();
            const tail = comboMatch[2].trim();

            analysis.education.university = uniPart;

            const degreeFromTail = (tail && tail.length) ? (() => {
              for (const entry of degreeMap) {
                if (entry.pattern.test(tail)) {
                  return entry.value;
                }
              }
              return '';
            })() : '';

            if (degreeFromTail) {
              analysis.education.degree = degreeFromTail;
            }

            const majorFromTail = (() => {
              for (const major of majorList) {
                const pattern = new RegExp(major.replace(/&/g, '(&|and)').replace(/\s+/g, '\\s+'), 'i');
                if (pattern.test(tail)) {
                  return major;
                }
              }
              const inMajor = tail.match(/\bin\s+([A-Za-z&\s]+)$/i);
              return inMajor && inMajor[1] ? inMajor[1].trim() : '';
            })();

            if (majorFromTail) {
              analysis.education.major = majorFromTail;
            }
          }
        }
        
        // Ensure proficiency is within bounds
        analysis.skills = analysis.skills.map(skill => ({
          ...skill,
          proficiency: Math.min(100, Math.max(0, skill.proficiency || 50)),
          yearsExperience: Math.max(0, skill.yearsExperience || 0)
        }));
        
        console.log(`Γ£à Resume analyzed: ${analysis.skills.length} skills, ${analysis.projects.length} projects, ${analysis.experiences.length} experiences extracted`);
        
        return analysis;
      });
    } catch (error) {
      console.error('Resume analysis error:', error);
      console.log('ΓÜá∩╕Å Falling back to enhanced text extraction...');
      
      // Enhanced fallback: Extract more data from resume text
      const keywords = {
        frontend: ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'bootstrap', 'next.js', 'nextjs', 'redux', 'sass', 'less'],
        backend: ['node', 'express', 'python', 'django', 'flask', 'java', 'spring', 'php', 'laravel', 'golang', 'go', 'rust', 'c#', '.net', 'ruby', 'rails'],
        database: ['mongodb', 'mysql', 'postgresql', 'sql', 'nosql', 'redis', 'firebase', 'dynamodb', 'cassandra', 'sqlite'],
        cloud: ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'heroku', 'vercel', 'netlify', 'digitalocean', 'lambda', 'ec2', 's3'],
        mobile: ['react native', 'flutter', 'android', 'ios', 'swift', 'kotlin'],
        tools: ['git', 'github', 'gitlab', 'jenkins', 'ci/cd', 'jira', 'figma', 'postman', 'webpack', 'vite']
      };
      
      const extractedSkills = [];
      const lowerText = resumeText.toLowerCase();
      const lines = resumeText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
      
      // Extract skills
      for (const [category, terms] of Object.entries(keywords)) {
        for (const term of terms) {
          if (lowerText.includes(term)) {
            const count = (lowerText.match(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length;
            extractedSkills.push({
              name: term.charAt(0).toUpperCase() + term.slice(1),
              category,
              proficiency: Math.min(80, 40 + (count * 10)),
              yearsExperience: 0
            });
          }
        }
      }
      
      // Try to extract projects (look for project-related patterns)
      const projects = [];
      const projectPatterns = [
        /(?:project|developed|built|created|designed)[\s:]+([A-Z][A-Za-z0-9\s\-]+)/gi,
        /([A-Z][A-Za-z0-9\s\-]+)(?:\s*[-ΓÇô]\s*|\s*:\s*)(?:a |an )?(?:web|mobile|full-stack|backend|frontend|app)/gi
      ];
      
      for (const pattern of projectPatterns) {
        let match;
        while ((match = pattern.exec(resumeText)) !== null) {
          const projectName = match[1].trim();
          if (projectName.length > 3 && projectName.length < 50 && !projects.some(p => p.name === projectName)) {
            // Try to find tech stack nearby
            const startIdx = Math.max(0, match.index - 100);
            const endIdx = Math.min(resumeText.length, match.index + 300);
            const context = resumeText.substring(startIdx, endIdx).toLowerCase();
            
            const techStack = [];
            for (const terms of Object.values(keywords)) {
              for (const term of terms) {
                if (context.includes(term) && !techStack.includes(term)) {
                  techStack.push(term.charAt(0).toUpperCase() + term.slice(1));
                }
              }
            }
            
            projects.push({
              name: projectName,
              description: '',
              techStack: techStack.slice(0, 5)
            });
          }
        }
      }
      
      // Try to extract education
      let education = { degree: '', university: '', year: 0, major: '' };
      const degreePatterns = [
        /(?:bachelor|b\.?s\.?|b\.?tech|b\.?e\.?|master|m\.?s\.?|m\.?tech|phd|diploma)/gi,
        /(?:computer science|information technology|software engineering|electronics|electrical|mechanical)/gi
      ];
      
      const yearPattern = /(?:20[0-2][0-9]|19[9][0-9])/g;
      const years = resumeText.match(yearPattern) || [];
      
      for (const line of lines) {
        const lowerLine = line.toLowerCase();
        if (lowerLine.includes('bachelor') || lowerLine.includes('b.tech') || lowerLine.includes('b.e') || lowerLine.includes('b.s')) {
          education.degree = 'Bachelor\'s Degree';
          if (lowerLine.includes('computer')) education.major = 'Computer Science';
          else if (lowerLine.includes('information')) education.major = 'Information Technology';
          else if (lowerLine.includes('software')) education.major = 'Software Engineering';
        } else if (lowerLine.includes('master') || lowerLine.includes('m.tech') || lowerLine.includes('m.s')) {
          education.degree = 'Master\'s Degree';
        }
        
        // Look for university names (common patterns)
        if (lowerLine.includes('university') || lowerLine.includes('college') || lowerLine.includes('institute')) {
          education.university = line.substring(0, 80);
        }
      }
      
      if (years.length > 0) {
        education.year = parseInt(years[years.length - 1]); // Usually graduation year is mentioned later
      }
      
      // Extract bio/professional summary
      let bio = '';
      const bioSectionPatterns = /(?:summary|objective|about|profile|professional summary)[\s:]*\n([\s\S]{1,500}?)(?:\n\n|$)/gi;
      const bioMatch = resumeText.match(bioSectionPatterns);
      if (bioMatch && bioMatch[0]) {
        bio = bioMatch[0]
          .replace(/(?:summary|objective|about|profile|professional summary)[\s:]*/gi, '')
          .trim()
          .substring(0, 500);
      }
      
      // Extract email
      let email = '';
      const emailMatch = resumeText.match(/[\w.-]+@[\w.-]+\.\w+/);
      if (emailMatch) {
        email = emailMatch[0];
      }
      
      // Extract phone number
      let phone = '';
      const phonePatterns = [
        /(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/,
        /\d{10}/,
        /(?:\+91|91)?[-.\s]?\d{5}[-.\s]?\d{5}/
      ];
      for (const pattern of phonePatterns) {
        const phoneMatch = resumeText.match(pattern);
        if (phoneMatch) {
          phone = phoneMatch[0];
          break;
        }
      }
      
      // Extract location (City, State format)
      let location = '';
      const locationPatterns = [
        /([A-Z][a-z]+(?:\s[A-Z][a-z]+)?),\s*([A-Z]{2})/,
        /([A-Z][a-z]+),\s*([A-Z][a-z]+(?:\s[A-Z][a-z]+)?)/,
        /(?:location|address|city)[\s:]+([A-Z][a-z]+(?:\s[A-Z][a-z]+)?(?:,\s*[A-Z]{2})?)/i
      ];
      for (const pattern of locationPatterns) {
        const locMatch = resumeText.match(pattern);
        if (locMatch) {
          location = locMatch[1] ? (locMatch[2] ? `${locMatch[1]}, ${locMatch[2]}` : locMatch[1]) : locMatch[0];
          break;
        }
      }
      
      // Extract LinkedIn URL
      let linkedinUrl = '';
      const linkedinMatch = resumeText.match(/linkedin\.com\/in\/([\w-]+)/i);
      if (linkedinMatch) {
        linkedinUrl = `https://linkedin.com/in/${linkedinMatch[1]}`;
      }
      
      // Extract GitHub username
      let githubUsername = '';
      const githubPatterns = [
        /github\.com\/([\w-]+)/i,
        /GitHub[\s:]+@?([\w-]+)/i
      ];
      for (const pattern of githubPatterns) {
        const githubMatch = resumeText.match(pattern);
        if (githubMatch && githubMatch[1]) {
          githubUsername = githubMatch[1];
          break;
        }
      }
      
      // Extract LeetCode username
      let leetcodeUsername = '';
      const leetcodePatterns = [
        /leetcode\.com\/([\w-]+)/i,
        /LeetCode[\s:]+@?([\w-]+)/i
      ];
      for (const pattern of leetcodePatterns) {
        const leetcodeMatch = resumeText.match(pattern);
        if (leetcodeMatch && leetcodeMatch[1]) {
          leetcodeUsername = leetcodeMatch[1];
          break;
        }
      }
      
      // Extract portfolio URL (non-LinkedIn/GitHub URLs)
      let portfolioUrl = '';
      const urlPattern = /https?:\/\/(?!(?:linkedin|github|leetcode)\.com)([\w.-]+\.[\w]{2,}(?:\/[\w.-]*)?)/i;
      const urlMatch = resumeText.match(urlPattern);
      if (urlMatch) {
        portfolioUrl = urlMatch[0];
      }
      
      // Extract certifications
      const certifications = [];
      for (const line of lines) {
        const lowerLine = line.toLowerCase();
        if ((lowerLine.includes('certified') || lowerLine.includes('certification') || lowerLine.includes('certificate')) 
            && line.length > 5 && line.length < 150) {
          const cleanedCert = line.trim();
          if (!certifications.includes(cleanedCert)) {
            certifications.push(cleanedCert);
          }
        }
      }
      
      // Log what was extracted
      console.log(`ΓÜá∩╕Å Fallback extraction: ${extractedSkills.length} skills, ${projects.length} projects, education: ${education.degree || 'none'}`);
      console.log(`ΓÜá∩╕Å Fallback extracted - Email: ${email || 'none'}, Phone: ${phone || 'none'}, Location: ${location || 'none'}`);
      console.log(`ΓÜá∩╕Å Fallback extracted - LinkedIn: ${linkedinUrl || 'none'}, GitHub: ${githubUsername || 'none'}, LeetCode: ${leetcodeUsername || 'none'}`);
      console.log(`ΓÜá∩╕Å Fallback extracted - Portfolio: ${portfolioUrl || 'none'}, Certifications: ${certifications.length}`);
      console.log(`ΓÜá∩╕Å Fallback extracted - Bio: ${bio ? bio.substring(0, 50) + '...' : 'none'}`);
      
      return {
        skills: extractedSkills.slice(0, 15),
        projects: projects.slice(0, 5),
        experiences: [], // Hard to extract without AI
        education,
        totalYearsExperience: 0,
        bio,
        location,
        email,
        phone,
        linkedinUrl,
        githubUsername,
        leetcodeUsername,
        portfolioUrl,
        certifications: certifications.slice(0, 10)
      };
    }
  }

  async generateDailyPlan({ user, goalSkills, personalSkills, goalHours, personalHours, targetRole, learningStyle, focusArea }) {
    try {
      const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      
      const prompt = `Generate a personalized daily learning plan for a student preparing for a ${targetRole} role.

**Student Profile:**
- Target Role: ${targetRole}
- Learning Style: ${learningStyle}
- Focus Area: ${focusArea}
- Available Time Today: ${goalHours + personalHours} hours (Goal Track: ${goalHours}h, Personal Track: ${personalHours}h)

**Goal Track Skills (70% - Career-focused):**
${goalSkills.map(s => `- ${s.name} (Mastery: ${s.mastery}%, Category: ${s.category})`).join('\n')}

**Personal Track Skills (30% - Interest-based):**
${personalSkills.map(s => `- ${s.name} (Mastery: ${s.mastery}%, Category: ${s.category})`).join('\n')}

Generate a practical daily plan with specific tasks. Return ONLY valid JSON in this format:
{
  "tasks": [
    {
      "skill": "Skill Name",
      "activity": "Specific activity (e.g., Practice, Read, Build, Review)",
      "description": "Brief description of what to do",
      "duration": minutes as number,
      "track": "goal" or "personal",
      "priority": "high", "medium", or "low"
    }
  ],
  "focusTip": "One motivational tip for the day"
}

Guidelines:
- Prioritize skills with lower mastery levels
- Mix theory (reading/watching) and practice (coding/building)
- Include realistic, actionable tasks
- Balance ${goalHours}h for goal track and ${personalHours}h for personal track
- Consider learning style: ${learningStyle}
- Total duration should match available time (${(goalHours + personalHours) * 60} minutes)`;

      const result = await this.executeWithFallback(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const response = await model.generateContent(prompt);
        return response.response.text();
      });

      // Clean and parse JSON
      let jsonText = result.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\s*/g, '');
      }
      
      const dailyPlan = JSON.parse(jsonText);
      return dailyPlan;

    } catch (error) {
      console.error('Error generating daily plan:', error);
      
      // Fallback to simple task generation
      const tasks = [];
      const goalMinutes = goalHours * 60;
      const personalMinutes = personalHours * 60;
      
      // Generate goal track tasks
      if (goalSkills.length > 0) {
        const timePerGoalSkill = Math.floor(goalMinutes / Math.min(goalSkills.length, 3));
        goalSkills.slice(0, 3).forEach(skill => {
          tasks.push({
            skill: skill.name,
            activity: skill.mastery < 50 ? 'Learn Basics' : 'Practice',
            description: skill.mastery < 50 
              ? `Study fundamentals of ${skill.name}` 
              : `Work on ${skill.name} coding challenges`,
            duration: timePerGoalSkill,
            track: 'goal',
            priority: skill.mastery < 40 ? 'high' : 'medium'
          });
        });
      }
      
      // Generate personal track tasks
      if (personalSkills.length > 0) {
        const timePerPersonalSkill = Math.floor(personalMinutes / Math.min(personalSkills.length, 2));
        personalSkills.slice(0, 2).forEach(skill => {
          tasks.push({
            skill: skill.name,
            activity: 'Explore',
            description: `Explore ${skill.name} through tutorials or projects`,
            duration: timePerPersonalSkill,
            track: 'personal',
            priority: 'low'
          });
        });
      }
      
      return {
        tasks,
        focusTip: 'Focus on consistent practice. Small steps lead to big progress!'
      };
    }
  }

  async generateChallenge({ skillName, difficulty, mode, currentMastery }) {
    // Detect programming language for code generation
    const detectLanguage = (skill) => {
      const skillLower = skill.toLowerCase();
      const languageMap = {
        'javascript': 'javascript',
        'js': 'javascript',
        'typescript': 'typescript',
        'ts': 'typescript',
        'python': 'python',
        'java': 'java',
        'c++': 'cpp',
        'cpp': 'cpp',
        'c#': 'csharp',
        'go': 'go',
        'golang': 'go',
        'rust': 'rust',
        'ruby': 'ruby',
        'php': 'php',
        'swift': 'swift',
        'kotlin': 'kotlin',
        'sql': 'sql',
        'react': 'javascript',
        'vue': 'javascript',
        'angular': 'typescript',
        'node': 'javascript',
        'express': 'javascript',
        'next': 'javascript',
        'html': 'javascript',
        'css': 'javascript',
        'bootstrap': 'javascript',
      };
      
      for (const [key, lang] of Object.entries(languageMap)) {
        if (skillLower.includes(key)) return lang;
      }
      // Default to javascript for unknown skills
      console.log(`ΓÜá∩╕Å Unknown language for skill "${skill}", defaulting to JavaScript`);
      return 'javascript';
    };
    
    // Check if skill is a coding skill
    const isCodingSkill = (skill) => {
      const codingKeywords = [
        'javascript', 'typescript', 'python', 'java', 'c++', 'cpp', 'c#', 'csharp',
        'go', 'golang', 'rust', 'ruby', 'php', 'swift', 'kotlin', 'sql',
        'react', 'vue', 'angular', 'node', 'express', 'mongodb', 'mysql', 'postgresql',
        'html', 'css', 'sass', 'scss', 'tailwind', 'bootstrap',
        'django', 'flask', 'spring', 'laravel', 'rails',
        'algorithm', 'data structure', 'dsa', 'leetcode', 'coding',
        'api', 'rest', 'graphql', 'backend', 'frontend', 'fullstack', 'full stack',
        'git', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'devops', 'ci/cd',
        'testing', 'jest', 'mocha', 'pytest', 'junit'
      ];
      const skillLower = skill.toLowerCase();
      return codingKeywords.some(keyword => skillLower.includes(keyword));
    };
    
    const language = detectLanguage(skillName);
    
    // Auto-determine mode based on skill type if not explicitly set to coding
    const actualMode = mode === 'coding' && !isCodingSkill(skillName) ? 'quiz' : mode;
    
    // Generate random topic variations for variety
    const challengeTopics = {
      'javascript': ['array manipulation', 'string processing', 'object operations', 'async/await', 'closures', 'DOM manipulation', 'event handling', 'error handling', 'array methods (map, filter, reduce)', 'prototype and classes'],
      'typescript': ['type annotations', 'interfaces', 'generics', 'type guards', 'utility types', 'enums', 'decorators', 'module systems'],
      'python': ['list comprehensions', 'dictionary operations', 'file handling', 'decorators', 'generators', 'context managers', 'regex', 'OOP concepts'],
      'react': ['state management', 'hooks (useState, useEffect)', 'component lifecycle', 'props handling', 'conditional rendering', 'event handlers', 'form handling', 'custom hooks'],
      'node': ['file system operations', 'HTTP server', 'middleware', 'async operations', 'streams', 'modules', 'error handling', 'environment variables'],
      'sql': ['SELECT queries', 'JOINs', 'aggregations', 'subqueries', 'window functions', 'indexes', 'transactions', 'stored procedures'],
      'default': ['fundamentals', 'best practices', 'common patterns', 'error handling', 'optimization', 'debugging', 'testing concepts']
    };
    
    // Get random topic for variety
    const getRandomTopic = (skill) => {
      const skillLower = skill.toLowerCase();
      let topics = challengeTopics['default'];
      for (const [key, topicList] of Object.entries(challengeTopics)) {
        if (skillLower.includes(key)) {
          topics = topicList;
          break;
        }
      }
      return topics[Math.floor(Math.random() * topics.length)];
    };
    
    const randomTopic = getRandomTopic(skillName);
    const randomSeed = Math.floor(Math.random() * 10000);
    
    try {
      const result = await this.executeWithFallback(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        
        let prompt;
        if (actualMode === 'quiz') {
          prompt = `Generate a ${difficulty} level multiple-choice quiz question about ${skillName}.
Focus on: ${randomTopic}
Random seed for variety: ${randomSeed}

The question should test practical understanding, not just theory.
Make sure this question is DIFFERENT from common questions - be creative!

Return ONLY valid JSON in this exact format:
{
  "type": "quiz",
  "question": "The question text",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Why this answer is correct",
  "hint": "A helpful hint without giving away the answer"
}`;
        } else {
          // Coding challenge - language specific
          prompt = `Generate a UNIQUE ${difficulty} level coding challenge for ${skillName}.
Specific topic to cover: ${randomTopic}
Random seed for variety: ${randomSeed}
The code should be written in ${language}.
The challenge should be completable in 5-15 minutes.
Current mastery: ${currentMastery}%

IMPORTANT: 
- Create a DIFFERENT challenge each time. Don't use generic examples!
- Focus on practical, real-world scenarios related to ${randomTopic}.
- Keep it simple and focused - students should understand what to do immediately
- Provide clear, concise instructions

Return ONLY valid JSON in this exact format:
{
  "type": "coding",
  "title": "Short, clear challenge title",
  "description": "Clear problem description in 2-3 sentences with specific requirements for ${skillName}",
  "language": "${language}",
  "starterCode": "// Clean starter code in ${language} with function signature",
  "testCases": [
    {"input": "simple test 1", "expectedOutput": "output 1"},
    {"input": "edge case test", "expectedOutput": "output 2"}
  ],
  "hints": ["First helpful hint", "Second hint if stuck", "Final hint before solution"],
  "solutionApproach": "One-sentence approach to solve it"
}

KEEP IT SIMPLE: Only 2 test cases, 3 hints max, and concise descriptions.`;
        }
        
        console.log(`≡ƒÄ» Generating ${actualMode} challenge for ${skillName} (${language}) - Topic: ${randomTopic}`);
        const response = await model.generateContent(prompt);
        return response.response.text();
      });
      
      // Parse JSON response
      let jsonText = result.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\s*/g, '');
      }
      
      const parsedChallenge = JSON.parse(jsonText);
      console.log(`Γ£à Generated ${actualMode} challenge for ${skillName} successfully`);
      return parsedChallenge;
      
    } catch (error) {
      console.error(`Γ¥î Error generating challenge for ${skillName}:`, error.message);
      console.error('Falling back to template challenge');
      
      // Language-specific fallback starter code
      const getStarterCode = (lang, skill) => {
        const templates = {
          'python': `# ${skill} Challenge\ndef solution(input_data):\n    # Your code here\n    return input_data`,
          'java': `// ${skill} Challenge\npublic class Solution {\n    public static Object solution(Object input) {\n        // Your code here\n        return input;\n    }\n}`,
          'typescript': `// ${skill} Challenge\nfunction solution(input: any): any {\n  // Your code here\n  return input;\n}`,
          'cpp': `// ${skill} Challenge\n#include <iostream>\nusing namespace std;\n\nstring solution(string input) {\n    // Your code here\n    return input;\n}`,
          'go': `// ${skill} Challenge\npackage main\n\nfunc solution(input string) string {\n    // Your code here\n    return input\n}`,
          'rust': `// ${skill} Challenge\nfn solution(input: &str) -> String {\n    // Your code here\n    input.to_string()\n}`,
          'ruby': `# ${skill} Challenge\ndef solution(input)\n  # Your code here\n  input\nend`,
          'csharp': `// ${skill} Challenge\npublic class Solution {\n    public static object Solve(object input) {\n        // Your code here\n        return input;\n    }\n}`,
          'sql': `-- ${skill} Challenge\nSELECT * FROM table_name\nWHERE condition;`,
          'javascript': `// ${skill} Challenge\nfunction solution(input) {\n  // Your code here\n  return input;\n}`
        };
        return templates[lang] || templates['javascript'];
      };
      
      // Fallback challenges
      if (actualMode === 'quiz') {
        return {
          type: 'quiz',
          question: `What is a key concept in ${skillName}?`,
          options: [
            `Understanding core principles of ${skillName}`,
            `Memorizing syntax only`,
            `Avoiding practice`,
            `Skipping fundamentals`
          ],
          correctIndex: 0,
          explanation: `Mastering ${skillName} requires understanding core principles through consistent practice.`,
          hint: `Think about what matters most for real-world application.`
        };
      } else {
        console.log(`≡ƒô¥ Using fallback template for ${skillName} in ${language}`);
        return {
          type: 'coding',
          title: `${skillName} Practice Challenge - ${randomTopic}`,
          description: `Write a function that demonstrates your understanding of ${skillName} fundamentals, specifically focusing on ${randomTopic}. Solve this problem using ${language}.`,
          language: language,
          starterCode: getStarterCode(language, skillName),
          testCases: [
            { input: 'test', expectedOutput: 'test' }
          ],
          hints: [`Start with the basic structure in ${language}`, `Consider edge cases`, `Use ${randomTopic} concepts`],
          solutionApproach: `Apply fundamental ${skillName} concepts related to ${randomTopic} to solve this problem.`
        };
      }
    }
  }

  async evaluateAnswer({ skillName, challengeType, challenge, userAnswer, expectedAnswer }) {
    try {
      const result = await this.executeWithFallback(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        
        const prompt = `Evaluate this ${skillName} ${challengeType} answer.

Challenge: ${JSON.stringify(challenge)}
User's Answer: ${userAnswer}
Expected: ${expectedAnswer || 'See challenge for correct answer'}

Return ONLY valid JSON:
{
  "correct": true/false,
  "score": 0-100,
  "feedback": "Constructive feedback on the answer",
  "hints": ["Improvement hint 1", "Improvement hint 2"],
  "explanation": "Explanation of the correct approach"
}

Be encouraging but honest. Focus on learning.`;
        
        const response = await model.generateContent(prompt);
        return response.response.text();
      });
      
      let jsonText = result.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\s*/g, '');
      }
      
      return JSON.parse(jsonText);
      
    } catch (error) {
      console.error('Error evaluating answer:', error);
      
      // Simple fallback evaluation
      const isCorrect = userAnswer?.toString().toLowerCase() === expectedAnswer?.toString().toLowerCase();
      return {
        correct: isCorrect,
        score: isCorrect ? 100 : 30,
        feedback: isCorrect ? 'Great job! Your answer is correct.' : 'Not quite right. Review the concept and try again.',
        hints: ['Review the fundamentals', 'Practice similar problems'],
        explanation: `The expected answer demonstrates proper ${skillName} understanding.`
      };
    }
  }

  async generatePracticeFeedback({ skillName, previousMastery, newMastery, performanceScore, duration, correctAnswers, totalChallenges }) {
    try {
      const result = await this.executeWithFallback(async (genAI) => {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        
        const prompt = `Generate encouraging practice session feedback.

Session Summary:
- Skill: ${skillName}
- Duration: ${duration} minutes
- Score: ${correctAnswers}/${totalChallenges} correct (${performanceScore}%)
- Mastery: ${previousMastery}% ΓåÆ ${newMastery}% (+${newMastery - previousMastery}%)

Return ONLY valid JSON:
{
  "summary": "One sentence summary of performance",
  "strengths": ["What they did well"],
  "improvements": ["What to focus on next"],
  "motivation": "An encouraging message",
  "nextSteps": "Specific suggestion for next practice"
}`;
        
        const response = await model.generateContent(prompt);
        return response.response.text();
      });
      
      let jsonText = result.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
      } else if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\s*/g, '');
      }
      
      return JSON.parse(jsonText);
      
    } catch (error) {
      console.error('Error generating feedback:', error);
      
      const masteryGain = newMastery - previousMastery;
      return {
        summary: `You completed ${duration} minutes of ${skillName} practice with ${performanceScore}% accuracy.`,
        strengths: [performanceScore >= 70 ? 'Strong problem-solving' : 'Good persistence'],
        improvements: [performanceScore < 70 ? 'Focus on accuracy' : 'Try harder challenges'],
        motivation: masteryGain > 0 ? `Great progress! Your mastery increased by ${masteryGain}%!` : 'Keep practicing to improve!',
        nextSteps: `Continue with ${skillName} practice tomorrow to build retention.`
      };
    }
  }

  /**
   * Generate text response from prompt (for chat/voice interaction)
   * @param {string} prompt - The prompt to send to Gemini
   * @returns {Promise<string>} Generated text response
   */
  async generateText(prompt) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result = await model.generateContent(prompt);
        return result.response.text();
      });
    } catch (error) {
      console.error('Text generation error:', error);
      throw error;
    }
  }

  /**
   * Generate learning resources for a skill (AI fallback when pre-built not available)
   * @param {string} skillName - The skill to generate resources for
   * @returns {Promise<Array>} Array of learning resources
   */
  async generateLearningResources(skillName) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });
        
        const prompt = `Generate a learning guide with 6 high-quality resources for learning "${skillName}".

Include a mix of:
- Official documentation
- Video tutorials (YouTube preferred)
- Interactive tutorials/playgrounds
- Articles/blogs
- Cheat sheets

Return ONLY valid JSON array:
[
  {
    "id": "unique-id",
    "category": "doc|video|interactive|article|cheatsheet",
    "title": "Resource title",
    "url": "https://actual-url.com",
    "provider": "Website/Channel name",
    "difficulty": "beginner|intermediate|advanced",
    "estimatedMinutes": 30,
    "description": "Brief description of what you'll learn",
    "order": 1
  }
]

IMPORTANT:
- Use REAL, working URLs from well-known sites (MDN, YouTube, official docs, FreeCodeCamp, etc.)
- Order from beginner to advanced
- Estimated minutes should be realistic
- Return exactly 6 resources`;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        // Extract JSON
        if (text.startsWith('```json')) {
          text = text.replace(/```json\s*/g, '').replace(/```\s*$/g, '');
        } else if (text.startsWith('```')) {
          text = text.replace(/```\s*/g, '');
        }
        
        const resources = JSON.parse(text);
        
        // Validate and clean up resources
        return resources.map((r, idx) => ({
          id: r.id || `ai-${skillName.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
          category: ['doc', 'video', 'interactive', 'article', 'cheatsheet'].includes(r.category) ? r.category : 'article',
          title: r.title || `${skillName} Resource ${idx + 1}`,
          url: r.url || `https://www.google.com/search?q=${encodeURIComponent(skillName)}`,
          provider: r.provider || 'Various',
          difficulty: ['beginner', 'intermediate', 'advanced'].includes(r.difficulty) ? r.difficulty : 'beginner',
          estimatedMinutes: typeof r.estimatedMinutes === 'number' ? r.estimatedMinutes : 30,
          description: r.description || `Learn ${skillName}`,
          order: r.order || idx + 1
        }));
      });
    } catch (error) {
      console.error('Error generating learning resources:', error);
      throw error;
    }
  }

  /**
   * Generic method to generate content from a prompt
   * Used for quiz generation and other AI features
   */
  async generateContent(prompt) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const result = await model.generateContent(prompt);
        return result.response.text();
      });
    } catch (error) {
      console.error('Error generating content:', error);
      throw error;
    }
  }

  /**
   * Generate quiz questions on any topic for placement preparation
   */
  async generateTopicQuiz(topic, difficulty = 'medium', numQuestions = 5) {
    try {
      return await this.executeWithFallback(async (client) => {
        // Use gemini-1.5-flash instead of 2.0-flash (better quota on free tier)
        const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const difficultyGuide = {
          easy: 'Basic concepts, definitions, simple applications. Suitable for beginners.',
          medium: 'Moderate complexity, requires understanding and analysis. Interview-level questions.',
          hard: 'Advanced concepts, complex scenarios, requires deep knowledge. Expert-level questions.'
        };

        const prompt = `Generate ${numQuestions} multiple-choice quiz questions about "${topic}" for placement/interview preparation.

Difficulty: ${difficulty.toUpperCase()} - ${difficultyGuide[difficulty]}

Requirements:
- Each question should have 4 options (A, B, C, D)
- Only ONE correct answer per question
- Include detailed explanations for the correct answer
- Questions should test understanding, not just memorization
- Cover different aspects of the topic
- Make questions relevant for technical interviews
- Include practical scenarios where applicable

Format as JSON:
{
  "questions": [
    {
      "question": "Question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Option B",
      "explanation": "Detailed explanation of why this is correct and why others are wrong. Include key concepts."
    }
  ]
}

Ensure JSON is valid and properly formatted.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text().trim();
        
        // Parse JSON response
        const cleanedText = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleanedText);

        if (!parsed.questions || parsed.questions.length === 0) {
          throw new Error('No questions generated');
        }

        return parsed.questions;
      });
    } catch (error) {
      console.error('Topic quiz generation error:', error);
      throw error;
    }
  }
}

export default new GeminiService();
