const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { PrismaClient } = require('@prisma/client')
const { autenticar, apenasProfessr } = require('../middleware/auth')

const router = express.Router()
const prisma = new PrismaClient()

router.post('/registro', async (req, res) => {
    try {
        const { nome, telefone, cpf, senha, tipo } = req.body

        const usuarioExiste = await prisma.usuario.findFirst({
        where: { OR: [{ telefone }, { cpf }] }
        })

        if (usuarioExiste) {
        return res.status(400).json({ erro: 'Telefone ou CPF já cadastrado' })
        }

        const senhaHash = await bcrypt.hash(senha, 10)

        const usuario = await prisma.usuario.create({
        data: {
            nome,
            telefone,
            cpf,
            senha: senhaHash,
            tipo
        }
        })

        if (tipo === 'PROFESSOR') {
        await prisma.professor.create({
            data: {
            usuarioId: usuario.id,
            modalidade: req.body.modalidade || 'MUAY_THAI'
            }
        })
        }

        if (tipo === 'ALUNO') {
            await prisma.aluno.create({
                data: {
                usuarioId: usuario.id,
                plano: req.body.plano || 'COLETIVO',
                modalidade: req.body.modalidade || null,
                dataNascimento: req.body.dataNascimento ? new Date(req.body.dataNascimento) : null
                }
            })
        }

        const token = jwt.sign(
        { id: usuario.id, tipo: usuario.tipo },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
        )

        res.status(201).json({
        token,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            tipo: usuario.tipo
        }
        })

    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
    })

    router.post('/login', async (req, res) => {
    try {
        const { telefone, senha } = req.body

        const usuario = await prisma.usuario.findUnique({
        where: { telefone }
        })

        if (!usuario) {
        return res.status(404).json({ erro: 'Usuário não encontrado' })
        }

        const senhaCorreta = await bcrypt.compare(senha, usuario.senha)

        if (!senhaCorreta) {
        return res.status(401).json({ erro: 'Senha incorreta' })
        }

        const token = jwt.sign(
        { id: usuario.id, tipo: usuario.tipo },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
        )

        res.json({
        token,
        usuario: {
            id: usuario.id,
            nome: usuario.nome,
            tipo: usuario.tipo
        }
        })

    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
    })

        router.put('/perfil', autenticar, async (req, res) => {
    try {
        const { chavePix } = req.body

        const professor = await prisma.professor.update({
        where: { usuarioId: req.usuario.id },
        data: { chavePix }
        })

        res.json({ mensagem: 'Chave Pix atualizada!', professor })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
    })

    router.get('/perfil', autenticar, async (req, res) => {
    try {
        const usuario = await prisma.usuario.findUnique({
        where: { id: req.usuario.id },
        select: {
            id: true,
            nome: true,
            telefone: true,
            cpf: true,
            tipo: true,
            professor: true,
            aluno: true
        }
        })
        res.json(usuario)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
    })

    router.post('/recuperar-senha', async (req, res) => {
    try {
        const { telefone, dataNascimento } = req.body

        const usuario = await prisma.usuario.findUnique({
        where: { telefone: telefone.replace(/\D/g, '') },
        include: { aluno: true }
        })

        if (!usuario) {
        return res.status(404).json({ erro: 'Dados não conferem' })
        }

        if (!usuario.aluno?.dataNascimento) {
        return res.status(400).json({ erro: 'Data de nascimento não cadastrada. Fale com o professor.' })
        }

        const [dia, mes, ano] = dataNascimento.split('/')
        const dataInformada = new Date(`${ano}-${mes}-${dia}`).toDateString()
        const dataCadastrada = new Date(usuario.aluno.dataNascimento).toDateString()

        if (dataInformada !== dataCadastrada) {
        return res.status(400).json({ erro: 'Dados não conferem' })
        }

        const senhaTemp = Math.floor(100000 + Math.random() * 900000).toString()
        const senhaHash = await bcrypt.hash(senhaTemp, 10)

        await prisma.usuario.update({
        where: { id: usuario.id },
        data: { senha: senhaHash }
        })

        res.json({
        mensagem: 'Senha redefinida!',
        senhaTemporaria: senhaTemp,
        nome: usuario.nome
        })

    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
    })

    router.put('/perfil/aluno', autenticar, async (req, res) => {
        try {
            const { nome, telefone, dataNascimento, faixa } = req.body

            const dadosUsuario = {}
            if (nome) dadosUsuario.nome = nome
            if (telefone) dadosUsuario.telefone = telefone.replace(/\D/g, '')

            const dadosAluno = {}
            if (dataNascimento) {
            const [dia, mes, ano] = dataNascimento.split('/')
            dadosAluno.dataNascimento = new Date(`${ano}-${mes}-${dia}`)
            }
            if (faixa !== undefined) dadosAluno.faixa = faixa

            if (Object.keys(dadosUsuario).length > 0) {
            await prisma.usuario.update({
                where: { id: req.usuario.id },
                data: dadosUsuario
            })
            }

            if (Object.keys(dadosAluno).length > 0) {
            await prisma.aluno.update({
                where: { usuarioId: req.usuario.id },
                data: dadosAluno
            })
            }

            res.json({ mensagem: 'Perfil atualizado!' })
        } catch (erro) {
            res.status(500).json({ erro: erro.message })
        }
    })

    router.put('/trocar-senha', autenticar, async (req, res) => {
    try {
        const { senhaAtual, novaSenha } = req.body

        const usuario = await prisma.usuario.findUnique({
        where: { id: req.usuario.id }
        })

        const senhaCorreta = await bcrypt.compare(senhaAtual, usuario.senha)
        if (!senhaCorreta) {
        return res.status(400).json({ erro: 'Senha atual incorreta' })
        }

        if (novaSenha.length < 6) {
        return res.status(400).json({ erro: 'Nova senha deve ter pelo menos 6 caracteres' })
        }

        const senhaHash = await bcrypt.hash(novaSenha, 10)
        await prisma.usuario.update({
        where: { id: req.usuario.id },
        data: { senha: senhaHash }
        })

        res.json({ mensagem: 'Senha alterada com sucesso!' })
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})

router.get('/alunos', autenticar, apenasProfessr, async (req, res) => {
    try {
        const alunos = await prisma.aluno.findMany({
        include: {
            usuario: { select: { nome: true, telefone: true } },
            turmas: { include: { turma: { select: { nome: true, modalidade: true } } } },
            pagamentos: {
            orderBy: { criadoEm: 'desc' },
            take: 1
            }
        },
        orderBy: { usuario: { nome: 'asc' } }
        })
        res.json(alunos)
    } catch (erro) {
        res.status(500).json({ erro: erro.message })
    }
})


module.exports = router