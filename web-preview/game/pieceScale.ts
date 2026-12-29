import scale from '../../assets/scale.json' with {type:'json'}

export const pieceFactor = (type:keyof typeof scale.percent) => scale.percent[type]/100
