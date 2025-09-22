import mongoose from 'mongoose';

const playerSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref:'User' },
    nickname: String,
    email: String,
    score: { type:Number, default:0 },
    socketId: String
},{ _id:false });

const sessionSchema = new mongoose.Schema({
    quiz: { type: mongoose.Schema.Types.ObjectId, ref:'Quiz', required:true },
    mode: { type:String, enum:['live','async'], default:'live' },
    pin: { type:String, unique:true, index:true },
    status: { type:String, enum:['lobby','in_progress','finished'], default:'lobby' },
    currentQuestionIndex: { type:Number, default:0 },
    players: [playerSchema],
    startsAt: Date,
    endsAt: Date
},{ timestamps:true });

export default mongoose.model('Session', sessionSchema);