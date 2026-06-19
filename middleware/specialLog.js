function specialLog(req,res,next) {
    console.log(`Special Log: ${req.method} ${req.url} at ${new Date().toISOString()}`);
    next();
}

export default specialLog;