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

class CodeMirrorService {
  /**
   * Analyze code execution and compare with planned approach
   */
  async analyzeExecution(code, language, plannedSteps, executionTrace) {
    try {
      const genAI = getGeminiInstance();
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
      
      const prompt = this.buildAnalysisPrompt(code, language, plannedSteps, executionTrace);
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const analysis = response.text();
      
      return this.parseAnalysisResponse(analysis, executionTrace);
      
    } catch (error) {
      console.error('Code mirror analysis error:', error);
      return this.generateFallbackAnalysis(executionTrace);
    }
  }
  
  /**
   * Build AI analysis prompt
   */
  buildAnalysisPrompt(code, language, plannedSteps, executionTrace) {
    return `
You are an expert code execution analyzer. Compare the PLANNED execution flow with ACTUAL execution.

**CODE:**
\`\`\`${language}
${code}
\`\`\`

**PLANNED EXECUTION FLOW:**
${plannedSteps.map((step, i) => `${i + 1}. ${step.description}`).join('\n')}

**ACTUAL EXECUTION TRACE:**
Total Steps: ${executionTrace.steps.length}
${executionTrace.steps.slice(0, 20).map(step => 
  `Step ${step.stepNumber} (Line ${step.lineNumber}): ${step.code.trim()}`
).join('\n')}

**YOUR TASK:**
Analyze alignment between planned and actual execution. Return JSON:

{
  "flowAlignment": <0-100>,
  "logicDivergence": [
    {
      "step": <number>,
      "planned": "What they planned",
      "actual": "What actually happened",
      "severity": "minor|moderate|major"
    }
  ],
  "unexpectedBranches": [
    {
      "lineNumber": <number>,
      "reason": "Why this branch was unexpected"
    }
  ],
  "missingSteps": ["Steps they planned but didn't execute"],
  "extraSteps": ["Steps they executed but didn't plan"],
  "potentialBugs": [
    {
      "lineNumber": <number>,
      "type": "infinite-loop|null-reference|off-by-one|logic-error",
      "description": "What's wrong",
      "suggestion": "How to fix"
    }
  ],
  "performanceIssues": [
    {
      "lineNumber": <number>,
      "issue": "Description",
      "impact": "Performance impact"
    }
  ],
  "logicErrors": [
    {
      "lineNumber": <number>,
      "expected": "Expected behavior",
      "actual": "Actual behavior",
      "fix": "How to correct"
    }
  ],
  "summary": "Overall assessment of execution vs plan"
}

Focus on:
1. Logic flow alignment
2. Variable state changes
3. Unexpected branches or loops
4. Missing error handling
5. Off-by-one errors
6. Infinite loop risks
`;
  }
  
  /**
   * Parse AI response
   */
  parseAnalysisResponse(analysisText, executionTrace) {
    try {
      // Extract JSON from response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }
      
      const parsed = JSON.parse(jsonMatch[0]);
      
      // Ensure all arrays are actually arrays (not strings)
      const ensureArray = (value) => {
        if (!value) return [];
        if (Array.isArray(value)) return value;
        if (typeof value === 'string') {
          try {
            const parsedValue = JSON.parse(value);
            return Array.isArray(parsedValue) ? parsedValue : [];
          } catch {
            return [];
          }
        }
        return [];
      };
      
      return {
        alignment: {
          flowAlignment: parsed.flowAlignment || 50,
          logicDivergence: ensureArray(parsed.logicDivergence),
          unexpectedBranches: ensureArray(parsed.unexpectedBranches),
          missingSteps: ensureArray(parsed.missingSteps),
          extraSteps: ensureArray(parsed.extraSteps)
        },
        insights: {
          potentialBugs: ensureArray(parsed.potentialBugs),
          performanceIssues: ensureArray(parsed.performanceIssues),
          logicErrors: ensureArray(parsed.logicErrors)
        },
        summary: parsed.summary || 'Execution completed',
        analyzedAt: new Date()
      };
      
    } catch (error) {
      console.error('Failed to parse AI response:', error);
      console.error('Raw response:', analysisText);
      return this.generateFallbackAnalysis(executionTrace);
    }
  }
  
  /**
   * Fallback analysis without AI
   */
  generateFallbackAnalysis(executionTrace) {
    return {
      alignment: {
        flowAlignment: 50,
        logicDivergence: [],
        unexpectedBranches: [],
        missingSteps: [],
        extraSteps: []
      },
      insights: {
        potentialBugs: [],
        performanceIssues: [],
        logicErrors: []
      },
      summary: 'Basic execution trace captured. AI analysis unavailable.',
      analyzedAt: new Date()
    };
  }
  
  /**
   * Simulate code execution (simplified tracer)
   */
  async simulateExecution(code, language) {
    // This is a simplified version - in production, you'd use:
    // - JavaScript: vm module or isolated-vm
    // - Python: subprocess with timeout
    // - Java: compile & run in sandbox
    
    const steps = [];
    const lines = code.split('\n').filter(line => line.trim());
    
    lines.forEach((line, index) => {
      if (line.trim() && !line.trim().startsWith('//') && !line.trim().startsWith('#')) {
        steps.push({
          stepNumber: steps.length + 1,
          lineNumber: index + 1,
          code: line.trim(),
          variableStates: [],
          callStack: ['main'],
          timestamp: Date.now() + steps.length * 100
        });
      }
    });
    
    return {
      steps,
      totalSteps: steps.length,
      executionTime: steps.length * 100,
      status: 'completed'
    };
  }
}

export default new CodeMirrorService();
