const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.post('/', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { alunoId, turmaId } = req.body
        const hoje = new Date()
        hoje.setHours(0, 0, 0, 0)
        const amanha = new Date(hoje)
        amanha.setDate(amanha.getDate() + 1)

    const jaRegistrado = await prisma.presenca.findFirst({
        where: { alunoId, turmaId, data: { gte: hoje, lt: amanha } }
    })

    if (jaRegistrado) {
        await prisma.presenca.delete({ where: { id: jaRegistrado.id } })
        return res.json({ presente: false, mensagem: 'Presença removida' })
    }

    await prisma.presenca.create({ data: { alunoId, turmaId } })
        res.json({ presente: true, mensagem: 'Presença registrada!' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/turma/:turmaId', autenticar, async (req, res) => {
    try {
        const hoje = new Date()
        hoje.setHours(0, 0, 0, 0)
        const amanha = new Date(hoje)
        amanha.setDate(amanha.getDate() + 1)

    const presencas = await prisma.presenca.findMany({
        where: { turmaId: req.params.turmaId, data: { gte: hoje, lt: amanha } },
        include: { aluno: { include: { usuario: { select: { nome: true } } } } }
    })

    res.json(presencas)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/aluno', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
    })

    const presencas = await prisma.presenca.findMany({
        where: { alunoId: aluno.id },
        include: { turma: { select: { nome: true } } },
        orderBy: { data: 'desc' },
        take: 30
    })

    res.json(presencas)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router