import Session from '../models/Session.js';

export function setupRealtime(io){
    io.on('connection', (socket)=>{
        socket.on('join-session', async ({ pin, email, nickname })=>{
            const s = await Session.findOne({ pin });
            if(!s) 
                return socket.emit('error-msg', 'Sesión no encontrada');
            socket.join(pin);
            await Session.updateOne({ _id:s._id, 'players.email': { $ne: email } }, { $push: { players: { email, nickname, socketId: socket.id, score:0 } } });
            io.to(pin).emit('players-count', { count: (await Session.findOne({pin})).players.length });
        });

        socket.on('start-session', async ({ pin })=>{
            const s = await Session.findOneAndUpdate({ pin }, { status:'in_progress' }, { new:true });
            io.to(pin).emit('session-started', { currentQuestionIndex: s.currentQuestionIndex });
        });

        socket.on('advance-question', async ({ pin })=>{
            const s = await Session.findOne({ pin });
            const next = (s.currentQuestionIndex||0) + 1;
            await Session.updateOne({ _id:s._id }, { currentQuestionIndex: next });
            io.to(pin).emit('question-advanced', { currentQuestionIndex: next });
        });

        socket.on('show-leaderboard', ({ pin })=>{
            io.to(pin).emit('leaderboard-request');
        });
        
        socket.on('disconnect', ()=>{});
    });
}