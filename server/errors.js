class AppError extends Error{constructor(status,message,extra={}){super(message);this.status=status;this.extra=extra;}}
const ensure=(condition,status,message,extra)=>{if(!condition)throw new AppError(status,message,extra);};
module.exports={AppError,ensure};
