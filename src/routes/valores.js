const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.get('/', async (req, res) => {
    try {
        const { professorId } = req.query
        const valores = await prisma.configuracaoValor.findMany({
        where: professorId ? { professorId } : {}
        })
        res.json(valores)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.put('/:plano/:modalidade', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { valor } = req.body
        const professor = await prisma.professor.findUnique({
        where: { usuarioId: req.usuario.id }
        })
        const config = await prisma.configuracaoValor.upsert({
        where: { plano_modalidade_professorId: {
            plano: req.params.plano,
            modalidade: req.params.modalidade,
            professorId: professor.id
        }},
        update: { valor },
        create: { plano: req.params.plano, modalidade: req.params.modalidade, professorId: professor.id, valor }
        })
        res.json(config)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router