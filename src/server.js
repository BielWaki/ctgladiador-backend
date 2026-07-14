const express = require('express')
const cors = require('cors')
require('dotenv').config()

const authRoutes = require('./routes/auth')
const turmasRoutes = require('./routes/turmas')
const pagamentosRoutes = require('./routes/pagamentos')
const gastosRoutes = require('./routes/gastos')
const valoresRoutes = require('./routes/valores')
const notificacoesRoutes = require('./routes/notificacoes')
const presencasRoutes = require('./routes/presencas')




const app = express()

app.use(cors())
app.use(express.json())

app.use('/auth', authRoutes)
app.use('/turmas', turmasRoutes)
app.use('/pagamentos', pagamentosRoutes)
app.use('/gastos', gastosRoutes)
app.use('/valores', valoresRoutes)
app.use('/notificacoes', notificacoesRoutes)
app.use('/presencas', presencasRoutes)



app.get('/', (req, res) => {
    res.json({ message: 'CT Gladiador Fight API rodando!' })
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`)
})