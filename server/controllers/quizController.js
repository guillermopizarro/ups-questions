import Quiz from '../models/Quiz.js';
import Question from '../models/Question.js';
import { importMoodleXML } from '../services/moodleXmlImport.js';

export const createQuiz = async (req,res)=>{
    const { title, language } = req.body;
    const quiz = await Quiz.create({ title, language, owner:req.user.id });
    res.json(quiz);
};

export const addQuestion = async (req,res)=>{
    const { quizId } = req.params;
    const { prompt, options, timeLimitSec, points } = req.body;
    const q = await Question.create({ prompt, options, timeLimitSec, points });
    const quiz = await Quiz.findByIdAndUpdate(quizId, { $push: { questions: q._id } }, { new:true });
    res.json({ quiz, question:q });
};

export const importMoodle = async (req,res)=>{
    const { quizId } = req.params;
    const xml = req.body.xml;
    const qs = await importMoodleXML(xml);
    const ids = qs.map(q=>q._id);
    const quiz = await Quiz.findByIdAndUpdate(quizId, { $push: { questions: { $each: ids } } }, { new:true });
    res.json({ imported: qs.length, quiz });
};


export const listQuizzes = async (req,res)=>{
    const my = await Quiz.find({ owner:req.user.id }).populate('questions');
    res.json(my);
};