const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.get('/', autenticar, async (req, res) => {
    try {
        const turmas = await prisma.turma.findMany({
        include: {
            professor: { include: { usuario: { select: { nome: true } } } },
            aulas: true,
            alunos: {
            include: {
                aluno: {
                include: {
                    usuario: { select: { nome: true } }
                }
                }
            }
            }
        }
        })
        res.json(turmas)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.post('/', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { nome, modalidade, maxAlunos, tipoPlano } = req.body

        const professor = await prisma.professor.findUnique({
        where: { usuarioId: req.usuario.id }
        })

        const turma = await prisma.turma.create({
        data: { nome, modalidade, maxAlunos, tipoPlano: tipoPlano || 'COLETIVO', professorId: professor.id }
        })

        res.status(201).json(turma)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.post('/:turmaId/aulas', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { diaSemana, horarioInicio, horarioFim } = req.body

        const aula = await prisma.aula.create({
        data: {
            turmaId: req.params.turmaId,
            diaSemana,
            horarioInicio,
            horarioFim
        }
    })

    res.status(201).json(aula)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.put('/:turmaId/aulas/:aulaId/reagendar', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { novaData, novoHorarioInicio, novoHorarioFim, observacao } = req.body

        const aula = await prisma.aula.update({
        where: { id: req.params.aulaId },
        data: {
            dataEspecifica: new Date(novaData),
            horarioInicio: novoHorarioInicio,
            horarioFim: novoHorarioFim,
            status: 'REAGENDADA',
            observacao
        }
        })

        res.json(aula)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/aulas', autenticar, async (req, res) => {
    try {
        const aulas = await prisma.aula.findMany({
        where: { status: { not: 'CANCELADA' } },
        include: {
            turma: {
            include: {
                professor: {
                include: { usuario: { select: { nome: true } } }
                }
            }
            }
        },
        orderBy: { horarioInicio: 'asc' }
        })
        res.json(aulas)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/disponiveis', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
        })

        const turmas = await prisma.turma.findMany({
        where: aluno ? { tipoPlano: aluno.plano } : {},
        include: {
            professor: { include: { usuario: { select: { nome: true } } } },
            aulas: true,
            alunos: { include: { aluno: { include: { usuario: { select: { nome: true } } } } } }
        }
        })
        res.json(turmas)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.post('/:turmaId/entrar', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
        })

        if (!aluno) return res.status(404).json({ erro: 'Aluno não encontrado' })

        const turma = await prisma.turma.findUnique({
        where: { id: req.params.turmaId },
        include: { alunos: true }
        })

        if (turma.alunos.length >= turma.maxAlunos) {
        return res.status(400).json({ erro: 'Turma lotada' })
        }

        const jaInscrito = turma.alunos.find(a => a.alunoId === aluno.id)
        if (jaInscrito) return res.status(400).json({ erro: 'Você já está nesta turma' })

        const turmasAluno = await prisma.alunoTurma.findMany({
        where: { alunoId: aluno.id },
        include: { turma: true }
        })

        const mesmaModalidade = turmasAluno.find(at => at.turma.modalidade === turma.modalidade)
        if (mesmaModalidade) {
        return res.status(400).json({ erro: `Você já está em uma turma de ${turma.modalidade.replace('_', ' ')}` })
        }

        await prisma.alunoTurma.create({
        data: { alunoId: aluno.id, turmaId: req.params.turmaId }
        })

        res.json({ mensagem: 'Inscrito na turma com sucesso!' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.delete('/:turmaId/sair', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
        })

        await prisma.alunoTurma.delete({
        where: {
            alunoId_turmaId: {
            alunoId: aluno.id,
            turmaId: req.params.turmaId
            }
        }
        })

        res.json({ mensagem: 'Saiu da turma' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.delete('/:id', autenticar, apenasProfessr, async (req, res) => {
    try {
        const turma = await prisma.turma.findUnique({
        where: { id: req.params.id },
        include: { alunos: true }
        })

        if (!turma) return res.status(404).json({ erro: 'Turma não encontrada' })

        if (turma.alunos.length > 0) {
        return res.status(400).json({ erro: `Remova os ${turma.alunos.length} aluno(s) antes de excluir` })
        }

        await prisma.aula.deleteMany({ where: { turmaId: req.params.id } })
        await prisma.turma.delete({ where: { id: req.params.id } })

        res.json({ mensagem: 'Turma excluída!' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.delete('/:turmaId/aulas/:aulaId', autenticar, apenasProfessr, async (req, res) => {
    try {
        await prisma.aula.delete({ where: { id: req.params.aulaId } })
        res.json({ mensagem: 'Aula removida!' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.put('/:turmaId/aulas/:aulaId', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { diaSemana, horarioInicio, horarioFim } = req.body
        const aula = await prisma.aula.update({
        where: { id: req.params.aulaId },
        data: { diaSemana, horarioInicio, horarioFim }
        })
        res.json(aula)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router