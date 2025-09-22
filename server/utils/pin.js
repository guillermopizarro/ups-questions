export function generatePIN(length = 6){
    let pin = '';
    for (let i=0; i<length; i++) 
        pin += Math.floor(Math.random()*10);
    return pin;
}