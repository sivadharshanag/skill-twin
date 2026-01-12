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
        console.warn('⚠️ No Gemini API keys configured');
        return false;
      }
    }
    
    this.genAI = new GoogleGenerativeAI(this.apiKeys[this.currentKeyIndex]);
    return true;
  }

  rotateKey() {
    this.currentKeyIndex = (this.currentKeyIndex + 1) % this.apiKeys.length;
    this.genAI = new GoogleGenerativeAI(this.apiKeys[this.currentKeyIndex]);
    console.log(`🔄 Rotated to API key ${this.currentKeyIndex + 1}`);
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
        console.error(`❌ API key ${this.currentKeyIndex + 1} failed:`, error.message);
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
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

        const prompt = `You are an AI career coach analyzing a student's skill profile for internship readiness.

## Student Profile
- Overall Readiness: ${readinessScore}%
- Total Skills Tracked: ${skills.length}
- Weakest Skill: ${weakestSkill?.name || 'N/A'} (${weakestSkill?.mastery || 0}% mastery)
- Strongest Skill: ${strongestSkill?.name || 'N/A'} (${strongestSkill?.mastery || 0}% mastery)

## Skill Breakdown:
${skills.map(s => `- ${s.name}: ${s.mastery}% mastery, ${s.confidence}% confidence (${s.status})`).join('\n')}

Generate a concise, personalized insight (3-4 sentences) with:
1. An observation about their current state
2. The impact on internship readiness  
3. Specific actionable advice

Be encouraging but honest. Focus on what matters most for getting interviews.`;

        const result = await model.generateContent(prompt);
        const response = result.response.text();
        
        // Parse into structured format
        const lines = response.split('\n').filter(l => l.trim());
        return {
          observation: lines[0] || response.substring(0, 200),
          impact: lines[1] || "This affects your competitiveness in technical interviews.",
          advice: lines[2] || `Focus on ${weakestSkill?.name || 'weak areas'} to improve your profile.`
        };
      });
    } catch (error) {
      console.error('Gemini API error:', error);
      // Fallback to template
      return {
        observation: `Your profile shows ${readinessScore >= 70 ? 'strong' : 'developing'} technical skills with ${strongestSkill?.name || 'some areas'} as your strength.`,
        impact: `${weakestSkill ? `However, ${weakestSkill.name} needs improvement to meet industry standards.` : 'Continue building depth in your skillset.'}`,
        advice: `Focus on ${weakestSkill?.name || 'fundamentals'} through daily practice for 2-3 weeks.`
      };
    }
  }

  async generatePersonalizedRoadmap(skills, targetWeeks = 4) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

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

  async analyzeCodingSession(code, language, problemDescription) {
    try {
      return await this.executeWithFallback(async (client) => {
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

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
        const model = client.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

        const prompt = `Analyze this resume and extract detailed information. Return ONLY valid JSON, no markdown formatting.

Resume Text:
"""
${resumeText}
"""

Extract and return JSON in this exact format:
{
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
  "education": {
    "degree": "Degree name or empty string",
    "university": "University name or empty string",
    "year": graduation year or 0,
    "major": "Major/Field of study or empty string"
  },
  "totalYearsExperience": number (total professional experience in years)
}

Guidelines:
- Extract ALL technical skills mentioned (programming languages, frameworks, tools, cloud platforms, databases)
- Proficiency estimation:
  * 80-100: Multiple years of experience, led projects, expert-level keywords
  * 60-79: 1-2 years experience, multiple projects using the skill
  * 40-59: Some projects or coursework, basic to intermediate level
  * 20-39: Mentioned briefly, beginner level, or recently learned
- Categorize skills accurately: React/Vue/Angular=frontend, Node/Django/Spring=backend, AWS/Azure/Docker=cloud/devops, etc.
- If projects are mentioned, extract tech stack from descriptions
- Be generous with proficiency for students with strong project work
- Include soft skills only if exceptionally highlighted (Leadership, Communication)

Return ONLY the JSON object, no other text.`;

        const result = await model.generateContent(prompt);
        let text = result.response.text().trim();
        
        // Remove markdown code blocks if present
        text = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        
        const analysis = JSON.parse(text);
        
        // Validate and clean up the response
        if (!analysis.skills || !Array.isArray(analysis.skills)) {
          analysis.skills = [];
        }
        
        if (!analysis.projects || !Array.isArray(analysis.projects)) {
          analysis.projects = [];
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
        
        // Ensure proficiency is within bounds
        analysis.skills = analysis.skills.map(skill => ({
          ...skill,
          proficiency: Math.min(100, Math.max(0, skill.proficiency || 50)),
          yearsExperience: Math.max(0, skill.yearsExperience || 0)
        }));
        
        console.log(`✅ Resume analyzed: ${analysis.skills.length} skills extracted`);
        
        return analysis;
      });
    } catch (error) {
      console.error('Resume analysis error:', error);
      
      // Fallback: Basic keyword extraction
      const keywords = {
        frontend: ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'bootstrap'],
        backend: ['node', 'express', 'python', 'django', 'flask', 'java', 'spring', 'php', 'laravel'],
        database: ['mongodb', 'mysql', 'postgresql', 'sql', 'nosql', 'redis', 'firebase'],
        cloud: ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'heroku', 'vercel'],
        mobile: ['react native', 'flutter', 'android', 'ios', 'swift', 'kotlin']
      };
      
      const extractedSkills = [];
      const lowerText = resumeText.toLowerCase();
      
      for (const [category, terms] of Object.entries(keywords)) {
        for (const term of terms) {
          if (lowerText.includes(term)) {
            const count = (lowerText.match(new RegExp(term, 'g')) || []).length;
            extractedSkills.push({
              name: term.charAt(0).toUpperCase() + term.slice(1),
              category,
              proficiency: Math.min(80, 40 + (count * 10)),
              yearsExperience: 0
            });
          }
        }
      }
      
      return {
        skills: extractedSkills.slice(0, 15), // Limit to 15 skills
        projects: [],
        education: {
          degree: '',
          university: '',
          year: 0,
          major: ''
        },
        totalYearsExperience: 0
      };
    }
  }
}

export default new GeminiService();
