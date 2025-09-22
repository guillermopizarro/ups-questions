// Linear decay: faster answers get more points, 0..timeLimit
export function computePoints({ base=1000, timeLimitSec=30, timeMs=0, correct=false }){
    if(!correct) return 0;
    const remaining = Math.max(0, (timeLimitSec*1000 - timeMs));
    const ratio = remaining / (timeLimitSec*1000);
    return Math.round(base * (0.5 + 0.5*ratio)); // 50%..100%
}