import mongoose from 'mongoose';

const quizSchema = new mongoose.Schema({
    title: { type:String, required:true },
    language: { type:String, default:'es' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref:'User', required:true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref:'Question' }],
    visibility: { type:String, enum:['private','org','public'], default:'private' }
},{ timestamps:true });

export default mongoose.model('Quiz', quizSchema);