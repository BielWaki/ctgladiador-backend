const express = require('express')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.get('/', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { mes, ano } = req.query
        const gastos = await prisma.gasto.findMany({
        where: {
            mes: mes ? parseInt(mes) : undefined,
            ano: ano ? parseInt(ano) : undefined
        },
        orderBy: { criadoEm: 'desc' }
        })

    const total = gastos.reduce((acc, g) => acc + g.valor, 0)
    res.json({ gastos, total })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.post('/', autenticar, apenasProfessr, async (req, res) => {
    try {
        const { categoria, descricao, valor, mes, ano } = req.body

        const gasto = await prisma.gasto.create({
        data: { categoria, descricao, valor, mes, ano }
        })

        res.status(201).json(gasto)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.delete('/:id', autenticar, apenasProfessr, async (req, res) => {
    try {
        await prisma.gasto.delete({ where: { id: req.params.id } })
        res.json({ mensagem: 'Gasto removido' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

module.exports = router