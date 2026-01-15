import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Analyze stress patterns from keystroke and pause data
 */
export const analyzeStressPatterns = async (session) => {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const prompt = buildStressAnalysisPrompt(session);
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const analysis = response.text();
    
    return parseStressAnalysis(analysis);
  } catch (error) {
    console.error('Error analyzing stress patterns:', error);
    throw error;
  }
};

/**
 * Calculate pressure score based on various metrics
 */
export const calculatePressureScore = (session) => {
  const metrics = session.analysis?.performanceMetrics || {};
  
  // Factors that increase pressure score (0-100)
  let score = 0;
  
  // Time pressure (30 points max)
  const timeUsedPercentage = (session.timeSpent / session.timeLimit) * 100;
  if (timeUsedPercentage > 90) score += 30;
  else if (timeUsedPercentage > 75) score += 20;
  else if (timeUsedPercentage > 50) score += 10;
  
  // Pause frequency (20 points max)
  const totalPauses = metrics.totalPauses || 0;
  if (totalPauses > 10) score += 20;
  else if (totalPauses > 5) score += 10;
  else if (totalPauses > 2) score += 5;
  
  // Backspace rate (20 points max)
  const backspacePercentage = metrics.backspacePercentage || 0;
  if (backspacePercentage > 40) score += 20;
  else if (backspacePercentage > 25) score += 15;
  else if (backspacePercentage > 10) score += 8;
  
  // Typing speed variability (15 points max)
  const avgSpeed = metrics.averageTypingSpeed || 0;
  const peakSpeed = metrics.peakTypingSpeed || 0;
  const speedVariability = peakSpeed > 0 ? (peakSpeed - avgSpeed) / peakSpeed : 0;
  if (speedVariability > 0.5) score += 15;
  else if (speedVariability > 0.3) score += 10;
  else if (speedVariability > 0.15) score += 5;
  
  // Long pauses (15 points max)
  const longestPause = metrics.longestPause || 0;
  if (longestPause > 120) score += 15; // 2+ minutes
  else if (longestPause > 60) score += 10; // 1+ minutes
  else if (longestPause > 30) score += 5; // 30+ seconds
  
  return Math.min(100, Math.round(score));
};

/**
 * Detect panic moments based on keystroke patterns
 */
export const detectPanicMoments = (session) => {
  const panicMoments = [];
  const keystrokes = session.keystrokeEvents || [];
  const pauses = session.pauseEvents || [];
  
  // Analyze keystroke bursts followed by mass deletions
  let recentKeystrokes = [];
  for (let i = 0; i < keystrokes.length; i++) {
    const event = keystrokes[i];
    recentKeystrokes.push(event);
    
    // Keep only last 50 keystrokes
    if (recentKeystrokes.length > 50) {
      recentKeystrokes.shift();
    }
    
    // Check for rapid backspacing
    const recentBackspaces = recentKeystrokes.filter(k => 
      k.key === 'Backspace' && 
      new Date() - new Date(k.timestamp) < 10000 // last 10 seconds
    );
    
    if (recentBackspaces.length > 10) {
      panicMoments.push({
        timestamp: event.timestamp,
        reason: 'Rapid deletion of code - possible wrong approach',
        severity: 'severe'
      });
    }
  }
  
  // Detect unusually long pauses (>60 seconds)
  pauses.forEach(pause => {
    if (pause.duration > 60) {
      panicMoments.push({
        timestamp: pause.startTime,
        reason: `Long pause (${Math.round(pause.duration)}s) - possible mental block`,
        severity: pause.duration > 120 ? 'severe' : 'moderate'
      });
    }
  });
  
  // Check for time running out (last 10% of time with low progress)
  const timeUsedPercentage = (session.timeSpent / session.timeLimit) * 100;
  if (timeUsedPercentage > 90 && (!session.submittedCode || session.submittedCode.length < 50)) {
    panicMoments.push({
      timestamp: new Date(),
      reason: 'Time pressure - minimal code with deadline approaching',
      severity: 'severe'
    });
  }
  
  return panicMoments;
};

/**
 * Calculate performance metrics from session data
 */
export const calculatePerformanceMetrics = (session) => {
  const keystrokes = session.keystrokeEvents || [];
  const pauses = session.pauseEvents || [];
  
  if (keystrokes.length === 0) {
    return {
      averageTypingSpeed: 0,
      peakTypingSpeed: 0,
      totalPauses: pauses.length,
      longestPause: pauses.reduce((max, p) => Math.max(max, p.duration || 0), 0),
      backspacePercentage: 0,
      productivityRate: 0
    };
  }
  
  // Calculate typing speed over time (chars per minute)
  const speedSamples = [];
  for (let i = 0; i < keystrokes.length - 1; i += 10) {
    const windowEnd = Math.min(i + 10, keystrokes.length - 1);
    const windowStart = keystrokes[i];
    const windowFinish = keystrokes[windowEnd];
    
    const timeSpan = (new Date(windowFinish.timestamp) - new Date(windowStart.timestamp)) / 1000 / 60; // minutes
    if (timeSpan > 0) {
      const charsTyped = windowEnd - i;
      speedSamples.push(charsTyped / timeSpan);
    }
  }
  
  const averageTypingSpeed = speedSamples.length > 0 
    ? speedSamples.reduce((sum, s) => sum + s, 0) / speedSamples.length 
    : 0;
  const peakTypingSpeed = speedSamples.length > 0 
    ? Math.max(...speedSamples) 
    : 0;
  
  // Calculate backspace percentage
  const backspaces = keystrokes.filter(k => k.key === 'Backspace').length;
  const backspacePercentage = (backspaces / keystrokes.length) * 100;
  
  // Calculate productivity rate (useful chars vs deletions)
  const productivityRate = Math.max(0, 100 - backspacePercentage);
  
  // Pause metrics
  const totalPauses = pauses.length;
  const longestPause = pauses.reduce((max, p) => Math.max(max, p.duration || 0), 0);
  
  return {
    averageTypingSpeed: Math.round(averageTypingSpeed),
    peakTypingSpeed: Math.round(peakTypingSpeed),
    totalPauses,
    longestPause: Math.round(longestPause),
    backspacePercentage: Math.round(backspacePercentage * 10) / 10,
    productivityRate: Math.round(productivityRate)
  };
};

/**
 * Calculate stress intensity timeline for heatmap visualization
 * Returns array of stress data points over time
 */
export const calculateStressTimeline = (session) => {
  const keystrokes = session.keystrokeEvents || [];
  const pauses = session.pauseEvents || [];
  const sessionDuration = session.timeSpent || session.timeLimit;
  
  // Divide session into 30-second intervals
  const intervalSeconds = 30;
  const numIntervals = Math.ceil(sessionDuration / intervalSeconds);
  const timeline = [];
  
  const sessionStart = new Date(session.startTime).getTime();
  
  for (let i = 0; i < numIntervals; i++) {
    const intervalStart = sessionStart + (i * intervalSeconds * 1000);
    const intervalEnd = intervalStart + (intervalSeconds * 1000);
    
    // Get keystrokes in this interval
    const intervalKeystrokes = keystrokes.filter(k => {
      const timestamp = new Date(k.timestamp).getTime();
      return timestamp >= intervalStart && timestamp < intervalEnd;
    });
    
    // Get pauses in this interval
    const intervalPauses = pauses.filter(p => {
      const timestamp = new Date(p.startTime).getTime();
      return timestamp >= intervalStart && timestamp < intervalEnd;
    });
    
    // Calculate stress indicators for this interval
    const backspaces = intervalKeystrokes.filter(k => k.key === 'Backspace').length;
    const totalKeys = intervalKeystrokes.length;
    const backspaceRate = totalKeys > 0 ? (backspaces / totalKeys) * 100 : 0;
    
    const pauseCount = intervalPauses.length;
    const avgPauseDuration = intervalPauses.length > 0
      ? intervalPauses.reduce((sum, p) => sum + (p.duration || 0), 0) / intervalPauses.length
      : 0;
    
    // Calculate typing speed for this interval
    const typingSpeed = totalKeys > 0 ? (totalKeys / intervalSeconds) * 60 : 0;
    
    // Calculate time pressure (higher as deadline approaches)
    const timeElapsed = (i + 1) * intervalSeconds;
    const timeRemaining = sessionDuration - timeElapsed;
    const timePressure = Math.max(0, 100 - (timeRemaining / sessionDuration) * 100);
    
    // Calculate stress intensity (0-100)
    let stressIntensity = 0;
    
    // Backspace rate contributes up to 30 points
    stressIntensity += Math.min(30, backspaceRate * 0.75);
    
    // Pause frequency contributes up to 25 points
    stressIntensity += Math.min(25, pauseCount * 5);
    
    // Long pauses contribute up to 20 points
    stressIntensity += Math.min(20, avgPauseDuration / 6);
    
    // Time pressure contributes up to 25 points
    stressIntensity += Math.min(25, timePressure * 0.25);
    
    timeline.push({
      intervalIndex: i,
      timeElapsed: timeElapsed,
      timeRemaining: Math.max(0, timeRemaining),
      stressIntensity: Math.round(stressIntensity),
      indicators: {
        backspaceRate: Math.round(backspaceRate),
        pauseCount,
        avgPauseDuration: Math.round(avgPauseDuration),
        typingSpeed: Math.round(typingSpeed),
        timePressure: Math.round(timePressure)
      },
      events: {
        keystrokes: totalKeys,
        deletions: backspaces,
        pauses: pauseCount
      }
    });
  }
  
  return timeline;
};

/**
 * Calculate performance degradation metrics over time
 * Shows how decision quality and execution accuracy degrade under pressure
 */
export const calculatePerformanceDegradation = (session) => {
  const keystrokes = session.keystrokeEvents || [];
  const sessionDuration = session.timeSpent || session.timeLimit;
  
  if (keystrokes.length === 0) {
    return {
      degradationDetected: false,
      metrics: []
    };
  }
  
  // Divide session into 1-minute intervals for granular tracking
  const intervalSeconds = 60;
  const numIntervals = Math.ceil(sessionDuration / intervalSeconds);
  const metrics = [];
  
  const sessionStart = new Date(session.startTime).getTime();
  let baselineAccuracy = null;
  let baselineSpeed = null;
  
  for (let i = 0; i < numIntervals; i++) {
    const intervalStart = sessionStart + (i * intervalSeconds * 1000);
    const intervalEnd = intervalStart + (intervalSeconds * 1000);
    
    // Get keystrokes in this interval
    const intervalKeystrokes = keystrokes.filter(k => {
      const timestamp = new Date(k.timestamp).getTime();
      return timestamp >= intervalStart && timestamp < intervalEnd;
    });
    
    if (intervalKeystrokes.length === 0) {
      metrics.push({
        interval: i,
        minute: i + 1,
        accuracy: metrics[i - 1]?.accuracy || 100,
        speed: 0,
        decisionLatency: 0,
        degradation: 0
      });
      continue;
    }
    
    // Calculate accuracy (inverse of backspace rate)
    const backspaces = intervalKeystrokes.filter(k => k.key === 'Backspace').length;
    const totalKeys = intervalKeystrokes.length;
    const accuracy = Math.max(0, 100 - (backspaces / totalKeys) * 100);
    
    // Calculate typing speed
    const speed = (totalKeys / intervalSeconds) * 60;
    
    // Calculate decision latency (avg time between keystrokes)
    let totalGaps = 0;
    let gapCount = 0;
    for (let j = 1; j < intervalKeystrokes.length; j++) {
      const gap = new Date(intervalKeystrokes[j].timestamp).getTime() - 
                   new Date(intervalKeystrokes[j-1].timestamp).getTime();
      if (gap < 5000) { // Ignore pauses > 5 seconds
        totalGaps += gap;
        gapCount++;
      }
    }
    const avgGap = gapCount > 0 ? totalGaps / gapCount : 0;
    const decisionLatency = Math.round(avgGap);
    
    // Set baseline from first 2 intervals (when fresh)
    if (i < 2) {
      baselineAccuracy = baselineAccuracy === null ? accuracy : (baselineAccuracy + accuracy) / 2;
      baselineSpeed = baselineSpeed === null ? speed : (baselineSpeed + speed) / 2;
    }
    
    // Calculate degradation from baseline
    const accuracyDegradation = baselineAccuracy ? 
      Math.max(0, baselineAccuracy - accuracy) : 0;
    const speedDegradation = baselineSpeed && baselineSpeed > 0 ? 
      Math.max(0, ((baselineSpeed - speed) / baselineSpeed) * 100) : 0;
    
    const overallDegradation = (accuracyDegradation + speedDegradation) / 2;
    
    metrics.push({
      interval: i,
      minute: i + 1,
      accuracy: Math.round(accuracy * 10) / 10,
      speed: Math.round(speed),
      decisionLatency,
      degradation: Math.round(overallDegradation * 10) / 10,
      baseline: i < 2 ? {
        accuracy: Math.round(baselineAccuracy || accuracy),
        speed: Math.round(baselineSpeed || speed)
      } : undefined
    });
  }
  
  // Detect if significant degradation occurred
  const maxDegradation = Math.max(...metrics.map(m => m.degradation));
  const degradationDetected = maxDegradation > 20; // 20% drop is significant
  
  return {
    degradationDetected,
    maxDegradation: Math.round(maxDegradation),
    metrics,
    baseline: {
      accuracy: Math.round(baselineAccuracy || 100),
      speed: Math.round(baselineSpeed || 0)
    }
  };
};

/**
 * Determine stress level based on pressure score
 */
export const determineStressLevel = (pressureScore) => {
  if (pressureScore >= 75) return 'extreme';
  if (pressureScore >= 50) return 'high';
  if (pressureScore >= 25) return 'moderate';
  return 'low';
};

/**
 * Build AI prompt for stress analysis
 */
const buildStressAnalysisPrompt = (session) => {
  const metrics = session.analysis?.performanceMetrics || {};
  const panicMoments = session.analysis?.panicMoments || [];
  
  return `You are an expert interview coach analyzing a candidate's performance under time pressure.

**Session Details:**
- Problem: ${session.problemTitle} (${session.difficulty})
- Time Limit: ${session.timeLimit}s
- Time Spent: ${session.timeSpent}s
- Status: ${session.completionStatus}

**Performance Metrics:**
- Average Typing Speed: ${metrics.averageTypingSpeed} chars/min
- Peak Typing Speed: ${metrics.peakTypingSpeed} chars/min
- Total Pauses: ${metrics.totalPauses}
- Longest Pause: ${metrics.longestPause}s
- Backspace Rate: ${metrics.backspacePercentage}%
- Productivity: ${metrics.productivityRate}%

**Panic Moments Detected:**
${panicMoments.map(p => `- [${p.severity}] ${p.reason}`).join('\n') || 'None detected'}

**Code Submitted:**
\`\`\`
${session.submittedCode || 'No code submitted'}
\`\`\`

Provide a detailed analysis in the following JSON format:
{
  "aiAnalysis": "Overall assessment of performance under pressure",
  "strengthsUnderPressure": ["strength 1", "strength 2", ...],
  "weaknessesUnderPressure": ["weakness 1", "weakness 2", ...],
  "recommendations": ["recommendation 1", "recommendation 2", ...],
  "comparisonToNoPressure": "How would performance differ without time pressure"
}

Focus on stress management, time management, and interview readiness.`;
};

/**
 * Parse AI stress analysis response
 */
const parseStressAnalysis = (analysisText) => {
  try {
    // Try to extract JSON from the response
    const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        aiAnalysis: parsed.aiAnalysis || '',
        strengthsUnderPressure: Array.isArray(parsed.strengthsUnderPressure) 
          ? parsed.strengthsUnderPressure 
          : [],
        weaknessesUnderPressure: Array.isArray(parsed.weaknessesUnderPressure)
          ? parsed.weaknessesUnderPressure
          : [],
        recommendations: Array.isArray(parsed.recommendations)
          ? parsed.recommendations
          : [],
        comparisonToNoPressure: parsed.comparisonToNoPressure || ''
      };
    }
    
    // Fallback to text-only response
    return {
      aiAnalysis: analysisText,
      strengthsUnderPressure: [],
      weaknessesUnderPressure: [],
      recommendations: [],
      comparisonToNoPressure: ''
    };
  } catch (error) {
    console.error('Error parsing stress analysis:', error);
    return {
      aiAnalysis: analysisText,
      strengthsUnderPressure: [],
      weaknessesUnderPressure: [],
      recommendations: [],
      comparisonToNoPressure: ''
    };
  }
};
