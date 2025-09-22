import mongoose from 'mongoose';

const responseSchema = new mongoose.Schema({
    session: { type: mongoose.Schema.Types.ObjectId, ref:'Session', required:true },
    question: { type: mongoose.Schema.Types.ObjectId, ref:'Question', required:true },
    playerEmail: { type:String, required:true },
    selectedColor: { type:String, enum:['red','blue','yellow','green'], required:true },
    isCorrect: { type:Boolean, required:true },
    timeMs: { type:Number, required:true },
    pointsAwarded: { type:Number, required:true }
},{ timestamps:true });

export default mongoose.model('Response', responseSchema);