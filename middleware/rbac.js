
const requireRole = (...allowedRoles) => {
    return (req,res,next) => {
        //console.log('USER:', req.user);
       //console.log('ROLES:', allowedRoles);

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Access Denied'});
    }
    next()
 }
};
export  default requireRole