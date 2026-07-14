const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.get('/', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { mes, ano } = req.query
        const pagamentos = await prisma.pagamento.findMany({
        where: {
            mes: mes ? parseInt(mes) : undefined,
            ano: ano ? parseInt(ano) : undefined
        },
        include: {
            aluno: {
            include: {
                usuario: { select: { nome: true, telefone: true } }
            }
            }
        },
        orderBy: { criadoEm: 'desc' }
        })
        res.json(pagamentos)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/dashboard', autenticar, apenasProfessr, async (req, res) => {
    try {
        const mes = req.query.mes ? parseInt(req.query.mes) : new Date().getMonth() + 1
        const ano = req.query.ano ? parseInt(req.query.ano) : new Date().getFullYear()

        const pagamentos = await prisma.pagamento.findMany({
        where: { mes, ano }
        })

        const totalAlunos = await prisma.aluno.count()
        const pagos = pagamentos.filter(p => p.status === 'PAGO')
        const pendentes = pagamentos.filter(p => p.status !== 'PAGO')
        const receitaMes = pagos.reduce((acc, p) => acc + p.valor, 0)
        const pendenteMes = pendentes.reduce((acc, p) => acc + p.valor, 0)

        res.json({ mes, ano, totalAlunos, totalPagamentos: pagamentos.length, pagos: pagos.length, inadimplentes: pendentes.length, receitaMes, pendenteMes })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.post('/', autenticar, apenasProfessr, async (req, res) => {
    try {
    const { alunoId, valor, mes, ano } = req.body

    const pagamento = await prisma.pagamento.create({
        data: { alunoId, valor, mes, ano }
    })

    res.status(201).json(pagamento)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.put('/:id/pagar', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { metodo } = req.body

        const pagamento = await prisma.pagamento.update({
        where: { id: req.params.id },
        data: {
            status: 'PAGO',
            metodo,
            pagoEm: new Date()
        }
        })

    res.json(pagamento)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/meus', autenticar, async (req, res) => {
    try {
        const aluno = await prisma.aluno.findUnique({
        where: { usuarioId: req.usuario.id }
    })

    if (!aluno) {
        return res.status(404).json({ erro: 'Aluno não encontrado' })
    }

    const pagamentos = await prisma.pagamento.findMany({
        where: { alunoId: aluno.id },
        orderBy: { criadoEm: 'desc' }
    })

    res.json(pagamentos)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router