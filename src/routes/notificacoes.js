const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.post('/', autenticar, apenasProfessr, async (req, res) => {
    try {
    const { titulo, mensagem, turmaId } = req.body

    const professor = await prisma.professor.findUnique({
        where: { usuarioId: req.usuario.id }
    })

    const notificacao = await prisma.notificacao.create({
        data: {
            titulo,
            mensagem,
            professorId: professor.id,
            turmaId: turmaId || null
        }
    })

    res.status(201).json(notificacao)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/minhas', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id },
        include: { turmas: true }
    })

    const turmaIds = aluno?.turmas.map(t => t.turmaId) || []

    const notificacoes = await prisma.notificacao.findMany({
        where: {
            OR: [
            { turmaId: null },
            { turmaId: { in: turmaIds } }
            ]
        },
        include: {
            professor: { include: { usuario: { select: { nome: true } } } },
            turma: { select: { nome: true } },
            leituras: { where: { alunoId: aluno?.id } }
        },
        orderBy: { criadaEm: 'desc' }
    })

    res.json(notificacoes.map(n => ({
        ...n,
        lida: n.leituras.length > 0
        })))
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.put('/:id/ler', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
    })

    await prisma.notificacaoLeitura.upsert({
        where: { notificacaoId_alunoId: { notificacaoId: req.params.id, alunoId: aluno.id } },
        update: {},
        create: { notificacaoId: req.params.id, alunoId: aluno.id }
    })

    res.json({ mensagem: 'Marcada como lida' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/professor', autenticar, apenasProfessr, async (req, res) => {
    try {
        const professor = await prisma.professor.findUnique({
        where: { usuarioId: req.usuario.id }
    })

    const notificacoes = await prisma.notificacao.findMany({
        where: { professorId: professor.id },
        include: { turma: { select: { nome: true } } },
        orderBy: { criadaEm: 'desc' }
        })

        res.json(notificacoes)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router