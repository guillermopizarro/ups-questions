import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema({
    text: { type:String, required:true },
    color: { type:String, enum:['red','blue','yellow','green'], required:true },
    isCorrect: { type:Boolean, default:false }
},{ _id:false });


const questionSchema = new mongoose.Schema({
    type: { type:String, enum:['mcq','truefalse','survey','puzzle'], default:'mcq' },
    prompt: { type:String, required:true },
    options: { type:[optionSchema], validate: v => v && v.length === 4 },
    timeLimitSec: { type:Number, default: 30 },
    points: { type:Number, default: 1000 }
},{ timestamps:true });

export default mongoose.model('Question', questionSchema);