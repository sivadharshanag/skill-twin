import express from 'express';
import Simulation from '../models/Simulation.model.js';
import Skill from '../models/Skill.model.js';
import Activity from '../models/Activity.model.js';

const router = express.Router();

// Get simulation history
router.get('/:userId', async (req, res) => {
  try {
    const simulations = await Simulation.find({ userId: req.params.userId })
      .sort({ createdAt: -1 })
      .limit(10);
    
    res.json(simulations);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get latest simulation
router.get('/latest/:userId', async (req, res) => {
  try {
    const simulation = await Simulation.findOne({ userId: req.params.userId })
      .sort({ createdAt: -1 });
    
    res.json(simulation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run a new simulation
router.post('/run/:userId', async (req, res) => {
  try {
    const { type = 'internship', targetRole = 'Frontend Developer Intern' } = req.body;
    
    // Get current skills
    const skills = await Skill.find({ userId: req.params.userId });
    
    if (skills.length === 0) {
      return res.status(400).json({ error: 'No skills found. Complete skill assessment first.' });
    }
    
    // Calculate simulation results
    const result = calculateSimulation(skills, type, targetRole);
    
    // Create skill snapshot
    const skillSnapshot = skills.map(s => ({
      name: s.name,
      mastery: s.mastery,
      stability: s.stability,
      confidence: s.confidence,
      retention: s.retention
    }));
    
    // Save simulation
    const simulation = await Simulation.create({
      userId: req.params.userId,
      type,
      targetRole,
      ...result,
      skillSnapshot
    });
    
    // Log activity
    await Activity.create({
      userId: req.params.userId,
      type: 'simulation',
      action: `Ran ${type} readiness simulation`,
      impact: `Success probability: ${result.successProbability}%`
    });
    
    res.json(simulation);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Calculate simulation results based on skills
function calculateSimulation(skills, type, targetRole) {
  // Calculate overall scores
  const avgMastery = skills.reduce((sum, s) => sum + s.mastery, 0) / skills.length;
  const avgConfidence = skills.reduce((sum, s) => sum + s.confidence, 0) / skills.length;
  const avgStability = skills.reduce((sum, s) => sum + s.stability, 0) / skills.length;
  
  // Success probability formula
  // Weighted: Mastery 40%, Confidence 35%, Stability 25%
  const rawProbability = (avgMastery * 0.40) + (avgConfidence * 0.35) + (avgStability * 0.25);
  
  // Add some variance for realism
  const variance = (Math.random() - 0.5) * 10;
  const successProbability = Math.min(95, Math.max(5, Math.round(rawProbability + variance)));
  
  // Determine risk level
  let riskLevel = 'high';
  if (successProbability >= 70) riskLevel = 'low';
  else if (successProbability >= 50) riskLevel = 'medium';
  
  // Confidence under pressure (generally lower than regular confidence)
  const confidenceUnderPressure = Math.max(10, Math.round(avgConfidence * 0.85 + (Math.random() - 0.5) * 10));
  
  // Find failure areas (weakest skills)
  const sortedByWeakness = [...skills].sort((a, b) => {
    const avgA = (a.mastery + a.confidence) / 2;
    const avgB = (b.mastery + b.confidence) / 2;
    return avgA - avgB;
  });
  
  const failureAreas = sortedByWeakness.slice(0, 3).map(skill => {
    const avgScore = (skill.mastery + skill.confidence) / 2;
    const failProbability = Math.round(100 - avgScore + (Math.random() * 10));
    
    let reason = '';
    if (skill.confidence < skill.mastery - 10) {
      reason = `Low confidence (${Math.round(skill.confidence)}%) despite decent mastery indicates performance anxiety`;
    } else if (skill.mastery < 50) {
      reason = `Low mastery (${Math.round(skill.mastery)}%) combined with high complexity expectations`;
    } else if (skill.stability < 50) {
      reason = `Inconsistent performance (${Math.round(skill.stability)}% stability) suggests knowledge gaps`;
    } else {
      reason = `Overall skill level at ${Math.round(avgScore)}% may not meet requirements`;
    }
    
    return {
      area: `${skill.name} Technical Assessment`,
      probability: Math.min(90, failProbability),
      reason
    };
  });
  
  // Find strengths (strongest skills)
  const sortedByStrength = [...skills].sort((a, b) => {
    const avgA = (a.mastery + a.confidence) / 2;
    const avgB = (b.mastery + b.confidence) / 2;
    return avgB - avgA;
  });
  
  const strengths = sortedByStrength.slice(0, 3).map(skill => ({
    area: `${skill.name} Problem Solving`,
    confidence: Math.round((skill.mastery + skill.confidence) / 2)
  }));
  
  // Generate AI insight
  const weakestSkill = sortedByWeakness[0];
  const strongestSkill = sortedByStrength[0];
  
  const aiInsight = {
    observation: `Your simulation shows strong fundamentals in ${strongestSkill.name} but reveals vulnerability in ${weakestSkill.name}${confidenceUnderPressure < avgConfidence - 10 ? ' and timed scenarios' : ''}.`,
    impact: `Interviews for ${targetRole} often weight these areas heavily, affecting overall success probability.`,
    advice: successProbability >= 70 
      ? 'You\'re in good shape! Focus on maintaining your strengths while addressing minor gaps.'
      : `Focus on ${weakestSkill.name} practice and build confidence under pressure for 1-2 weeks before applying.`
  };
  
  return {
    successProbability,
    riskLevel,
    confidenceUnderPressure,
    failureAreas,
    strengths,
    aiInsight
  };
}

export default router;
