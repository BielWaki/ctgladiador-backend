const jwt = require('jsonwebtoken')

function autenticar(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1]

    if (!token) {
        return res.status(401).json({ erro: 'Token não fornecido' })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.usuario = decoded
        next()
    } catch (erro) {
        return res.status(401).json({ erro: 'Token inválido' })
    }
    }

    function apenasProfessr(req, res, next) {
    if (req.usuario.tipo !== 'PROFESSOR') {
        return res.status(403).json({ erro: 'Acesso restrito ao professor' })
    }
    next()
}

module.exports = { autenticar, apenasProfessr }