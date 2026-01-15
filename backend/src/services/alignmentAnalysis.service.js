import { GoogleGenerativeAI } from '@google/generative-ai';

// Initialize Gemini AI with API key rotation
const getGeminiInstance = () => {
  const apiKeys = [
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_API_KEY_2,
    process.env.GEMINI_API_KEY_3
  ].filter(Boolean);
  
  const randomKey = apiKeys[Math.floor(Math.random() * apiKeys.length)];
  return new GoogleGenerativeAI(randomKey);
};

class AlignmentAnalysisService {
  /**
   * Main analysis function: Compare thought vs implementation
   */
  async analyzeAlignment(thoughtData, implementationData, problemData) {
    try {
      const genAI = getGeminiInstance();
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      
      const prompt = this.buildAnalysisPrompt(thoughtData, implementationData, problemData);
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const analysis = response.text();
      
      // Parse AI response into structured data
      return this.parseAnalysisResponse(analysis, thoughtData, implementationData);
      
    } catch (error) {
      console.error('Alignment analysis error:', error);
      throw new Error('Failed to analyze thought-to-code alignment');
    }
  }
  
  /**
   * Build comprehensive analysis prompt
   */
  buildAnalysisPrompt(thoughtData, implementationData, problemData) {
    return `
You are an expert coding mentor analyzing the alignment between a student's PLANNED approach and their ACTUAL implementation.

**PROBLEM:**
Title: ${problemData.title}
Difficulty: ${problemData.difficulty}
Category: ${problemData.category}
Description: ${problemData.description}

**STUDENT'S PLANNED APPROACH (Before Coding):**
Explanation: ${thoughtData.explanation}
Approach Type: ${thoughtData.approachType}
Planned Steps:
${thoughtData.plannedSteps.map((step, i) => `${i + 1}. ${step.description}`).join('\n')}
Expected Time Complexity: ${thoughtData.expectedTimeComplexity || 'Not specified'}
Expected Space Complexity: ${thoughtData.expectedSpaceComplexity || 'Not specified'}
Identified Edge Cases: ${thoughtData.identifiedEdgeCases?.join(', ') || 'None mentioned'}

**STUDENT'S ACTUAL IMPLEMENTATION:**
Language: ${implementationData.language}
Code:
\`\`\`${implementationData.language}
${implementationData.code}
\`\`\`

Lines of Code: ${implementationData.linesOfCode}
Number of Edits: ${implementationData.numberOfEdits}
Major Rewrites: ${implementationData.majorRewrites}

**YOUR TASK:**
Analyze the alignment between what they PLANNED and what they IMPLEMENTED.

Return a JSON response with this EXACT structure:
{
  "alignmentScore": <0-100>,
  "scores": {
    "approachAlignment": <0-100>,
    "stepConsistency": <0-100>,
    "edgeCaseHandling": <0-100>,
    "complexityAlignment": <0-100>,
    "codeQuality": <0-100>
  },
  "drifts": [
    {
      "type": "<logic-switch|over-complication|under-implementation|missed-edge-case|approach-abandonment>",
      "severity": "<minor|moderate|major>",
      "description": "What diverged and why",
      "location": "Line X or Section Y",
      "impact": "How this affects solution quality"
    }
  ],
  "strengths": ["List specific strengths in alignment"],
  "weaknesses": ["List specific alignment gaps"],
  "recommendations": [
    {
      "category": "Planning|Implementation|Testing",
      "suggestion": "Specific actionable advice",
      "priority": "<low|medium|high>"
    }
  ],
  "geminiAnalysis": {
    "thoughtQuality": "Assessment of their planning quality",
    "implementationQuality": "Assessment of their coding quality",
    "alignmentSummary": "Overall alignment between plan and code",
    "interviewReadiness": "How this reflects interview performance potential"
  },
  "cognitivePatterns": ["Observable thinking patterns"],
  "improvementAreas": ["Specific areas needing work"]
}

**ANALYSIS FOCUS:**
1. Did they implement what they planned?
2. Did they follow their stated approach?
3. Did they handle edge cases they identified?
4. Did actual complexity match expected?
5. Where did they deviate and why?
6. Is deviation justified or shows lack of discipline?

Be honest, specific, and constructive. This analysis updates their SkillTwin AI model.

RESPOND ONLY WITH VALID JSON. NO MARKDOWN, NO EXPLANATIONS OUTSIDE JSON.
`;
  }
  
  /**
   * Parse AI response into structured format
   */
  parseAnalysisResponse(analysisText, thoughtData, implementationData) {
    try {
      // Remove markdown code blocks if present
      let cleanText = analysisText.trim();
      if (cleanText.startsWith('```json')) {
        cleanText = cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleanText.startsWith('```')) {
        cleanText = cleanText.replace(/```\n?/g, '');
      }
      
      const parsed = JSON.parse(cleanText);
      
      // Validate and ensure all required fields exist
      return {
        alignmentScore: Math.min(100, Math.max(0, parsed.alignmentScore || 0)),
        scores: {
          approachAlignment: parsed.scores?.approachAlignment || 0,
          stepConsistency: parsed.scores?.stepConsistency || 0,
          edgeCaseHandling: parsed.scores?.edgeCaseHandling || 0,
          complexityAlignment: parsed.scores?.complexityAlignment || 0,
          codeQuality: parsed.scores?.codeQuality || 0
        },
        drifts: parsed.drifts || [],
        strengths: parsed.strengths || [],
        weaknesses: parsed.weaknesses || [],
        recommendations: parsed.recommendations || [],
        geminiAnalysis: parsed.geminiAnalysis || {},
        cognitivePatterns: parsed.cognitivePatterns || [],
        improvementAreas: parsed.improvementAreas || [],
        analyzedAt: new Date()
      };
      
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.error('Raw response:', analysisText);
      
      // Fallback: Basic analysis without AI
      return this.generateBasicAnalysis(thoughtData, implementationData);
    }
  }
  
  /**
   * Fallback: Basic rule-based analysis
   */
  generateBasicAnalysis(thoughtData, implementationData) {
    const baseScore = 50;
    
    return {
      alignmentScore: baseScore,
      scores: {
        approachAlignment: baseScore,
        stepConsistency: baseScore,
        edgeCaseHandling: baseScore,
        complexityAlignment: baseScore,
        codeQuality: baseScore
      },
      drifts: [],
      strengths: ['Code submitted and compiled'],
      weaknesses: ['AI analysis temporarily unavailable'],
      recommendations: [{
        category: 'General',
        suggestion: 'Review your approach and implementation manually',
        priority: 'medium'
      }],
      geminiAnalysis: {
        thoughtQuality: 'Analysis pending',
        implementationQuality: 'Analysis pending',
        alignmentSummary: 'Please retry analysis',
        interviewReadiness: 'Pending'
      },
      cognitivePatterns: [],
      improvementAreas: ['Wait for AI analysis to complete'],
      analyzedAt: new Date()
    };
  }
  
  /**
   * Calculate SkillTwin metric updates
   */
  calculateSkillTwinUpdates(alignmentScore, drifts, previousMetrics = {}) {
    const {
      planningMaturity = 50,
      executionDiscipline = 50,
      problemSolvingStability = 50,
      interviewReadinessFactor = 50
    } = previousMetrics;
    
    // Calculate new metrics based on alignment
    const alignmentImpact = (alignmentScore - 50) / 50; // -1 to 1
    
    const newPlanningMaturity = this.adjustMetric(
      planningMaturity,
      alignmentImpact * 5 // Planning impact
    );
    
    const disciplineImpact = drifts.filter(d => d.type === 'approach-abandonment').length;
    const newExecutionDiscipline = this.adjustMetric(
      executionDiscipline,
      alignmentImpact * 5 - disciplineImpact * 3
    );
    
    const stabilityImpact = drifts.filter(d => d.severity === 'major').length;
    const newProblemSolvingStability = this.adjustMetric(
      problemSolvingStability,
      alignmentImpact * 3 - stabilityImpact * 2
    );
    
    const newInterviewReadiness = this.adjustMetric(
      interviewReadinessFactor,
      alignmentImpact * 4
    );
    
    return {
      metricsUpdated: [
        {
          metric: 'planningMaturity',
          previousValue: planningMaturity,
          newValue: newPlanningMaturity,
          change: newPlanningMaturity - planningMaturity
        },
        {
          metric: 'executionDiscipline',
          previousValue: executionDiscipline,
          newValue: newExecutionDiscipline,
          change: newExecutionDiscipline - executionDiscipline
        },
        {
          metric: 'problemSolvingStability',
          previousValue: problemSolvingStability,
          newValue: newProblemSolvingStability,
          change: newProblemSolvingStability - problemSolvingStability
        },
        {
          metric: 'interviewReadinessFactor',
          previousValue: interviewReadinessFactor,
          newValue: newInterviewReadiness,
          change: newInterviewReadiness - interviewReadinessFactor
        }
      ],
      planningMaturity: newPlanningMaturity,
      executionDiscipline: newExecutionDiscipline,
      problemSolvingStability: newProblemSolvingStability,
      interviewReadinessFactor: newInterviewReadiness
    };
  }
  
  /**
   * Adjust metric with bounds [0, 100]
   */
  adjustMetric(current, change) {
    const newValue = current + change;
    return Math.min(100, Math.max(0, Math.round(newValue)));
  }
  
  /**
   * Extract code metrics
   */
  extractCodeMetrics(code) {
    return {
      linesOfCode: code.split('\n').filter(line => line.trim().length > 0).length,
      hasLoops: /\b(for|while|do)\b/.test(code),
      hasRecursion: /\bfunction\s+\w+.*\{[\s\S]*\1[\s\S]*\}/.test(code),
      hasConditionals: /\b(if|else|switch|case)\b/.test(code),
      complexity: this.estimateComplexity(code)
    };
  }
  
  /**
   * Estimate code complexity
   */
  estimateComplexity(code) {
    let complexity = 1; // Base complexity
    complexity += (code.match(/\bif\b/g) || []).length;
    complexity += (code.match(/\bfor\b/g) || []).length * 2;
    complexity += (code.match(/\bwhile\b/g) || []).length * 2;
    complexity += (code.match(/\bswitch\b/g) || []).length;
    return complexity;
  }
}

export default new AlignmentAnalysisService();
