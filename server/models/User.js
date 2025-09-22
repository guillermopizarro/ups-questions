import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ROLES } from '../middleware/roles.js';

const userSchema = new mongoose.Schema({
    name: { type:String, required:true },
    email: { type:String, required:true, unique:true, match:/^[^@\s]+@[^@\s]+\.[^@\s]+$/ },
    role: { type:String, enum:Object.values(ROLES), default:ROLES.STUDENT },
    passwordHash: { type:String, required:true },
    org: { type:String, default:'UPS' }
},{ timestamps:true });

userSchema.methods.setPassword = async function(pw){
    this.passwordHash = await bcrypt.hash(pw, 10);
};
userSchema.methods.validatePassword = async function(pw){
    return bcrypt.compare(pw, this.passwordHash);
};
userSchema.methods.signJWT = function(){
    return jwt.sign({ id:this._id, role:this.role, email:this.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

export default mongoose.model('User', userSchema);