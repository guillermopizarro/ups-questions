import { parseStringPromise } from 'xml2js';
import Question from '../models/Question.js';

const COLORS = ['red','blue','yellow','green'];

export async function importMoodleXML(xml){
    const json = await parseStringPromise(xml);
    const items = json.quiz?.question || [];
    const created = [];
    for(const q of items){
        const name = q.name?.[0]?.text?.[0] || 'Pregunta';
        const prompt = q.questiontext?.[0]?.text?.[0] || name;
        const answers = q.answer || [];
        // take first four, mark correct if fraction>0
        const options = answers.slice(0,4).map((a, i)=>({
            text: a.text?.[0] || `Opción ${i+1}`,
            color: COLORS[i],
            isCorrect: (parseFloat(a.$?.fraction||'0')>0)
        }));
        while(options.length<4){
            options.push({ text:`Opción ${options.length+1}`, color: COLORS[options.length], isCorrect:false });
        }
        const doc = await Question.create({ type:'mcq', prompt, options, timeLimitSec: 30, points: 1000 });
        created.push(doc);
    }
    return created; // array of Question docs
}