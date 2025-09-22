import Session from '../models/Session.js';
import Quiz from '../models/Quiz.js';
import User from '../models/User.js';

export const stats = async (req,res)=>{
    const [users, quizzes, sessions] = await Promise.all([
        User.countDocuments(), Quiz.countDocuments(), Session.countDocuments()
    ]);
    res.json({ users, quizzes, sessions });
};

export const listUsers = async (req,res)=>{
    const list = await User.find().select('name email role createdAt');
    res.json(list);
};