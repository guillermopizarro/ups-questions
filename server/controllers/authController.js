import User from '../models/User.js';
import bcrypt from 'bcryptjs';
import { ROLES } from '../middleware/roles.js';

export const register = async (req,res)=>{
    const { name, email, password, role } = req.body;
    if(!/^.+@.+\..+$/.test(email)) return res.status(400).json({message:'Email inválido'});
    if(!email.endsWith('@est.ups.edu.ec') && role === ROLES.STUDENT){
        return res.status(400).json({message:'Debe usar correo académico @est.ups.edu.ec'});
    }
    const exists = await User.findOne({email});
    if(exists) 
        return res.status(409).json({message:'Ya existe'});
    const user = new User({ name, email, role: role||ROLES.STUDENT, passwordHash:'temp' });
    await user.setPassword(password);
    await user.save();
    const token = user.signJWT();
    res.json({ token, user: {id:user._id, name:user.name, email:user.email, role:user.role} });
};

export const login = async (req,res)=>{
    const { email, password } = req.body;
    const user = await User.findOne({email});
    if(!user) 
        return res.status(401).json({message:'Credenciales inválidas'});
    const ok = await user.validatePassword(password);
    if(!ok) 
        return res.status(401).json({message:'Credenciales inválidas'});
    const token = user.signJWT();
    res.json({ token, user: {id:user._id, name:user.name, email:user.email, role:user.role} });
};