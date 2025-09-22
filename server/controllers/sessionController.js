import Session from '../models/Session.js';
import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import Response from '../models/Response.js';
import { generatePIN } from '../utils/pin.js';
import { computePoints } from '../services/scoringService.js';

export const createSession = async (req,res)=>{
    const { quizId, mode, startsAt, endsAt } = req.body;
    const pin = generatePIN();
    const session = await Session.create({ quiz:quizId, mode:mode||'live', pin, status:'lobby', startsAt, endsAt });
    res.json(session);
};


export const getSessionByPin = async (req,res)=>{
    const { pin } = req.params;
    const session = await Session.findOne({ pin }).populate({ path:'quiz', populate:{ path:'questions' } });
    if(!session) 
        return res.status(404).json({message:'No existe la sesión'});
    res.json(session);
};


export const submitAnswer = async (req,res)=>{
    const { pin } = req.params;
    const { questionId, selectedColor, timeMs, email } = req.body;
    const session = await Session.findOne({ pin }).populate('quiz');
    const question = await Question.findById(questionId);
    const opt = question.options.find(o=>o.color===selectedColor);
    const correct = !!(opt && opt.isCorrect);
    const points = computePoints({ base:question.points, timeLimitSec: question.timeLimitSec, timeMs, correct });
    const rec = await Response.create({ session:session._id, question:question._id, playerEmail:email, selectedColor, isCorrect: correct, timeMs, pointsAwarded: points });
    // Update player score
    await Session.updateOne({ _id: session._id, 'players.email': email }, { $inc: { 'players.$.score': points } });
    res.json({ correct, points });
};