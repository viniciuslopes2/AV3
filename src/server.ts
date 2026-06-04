//bolo red velvet é muito bom
import express, { Request, Response, NextFunction } from 'express'
import cors from 'cors'
import 'dotenv/config'
import routes, { prisma } from './routes'

const variaveisObrigatorias = ['DATABASE_URL', 'JWT_SECRET']
const faltando = variaveisObrigatorias.filter(nome => !process.env[nome])
if (faltando.length > 0) {
  console.error(`\nVariável(is) de ambiente ausente(s): ${faltando.join(', ')}.`)
  console.error('Crie um arquivo .env na raiz do projeto (use o exemplo-env.txt como modelo) e tente novamente.')
  process.exit(1)
}

const app = express()

app.use(cors())
app.use(express.json())
app.use(routes)

app.use((_req: Request, res: Response) => {
  res.status(404).json({ mensagem: 'Rota não encontrada.' })
})

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err)
  res.status(500).json({ mensagem: 'Erro interno do servidor.' })
})

const PORT = Number(process.env.PORT) || 3333

const server = app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`))

// Falha de inicialização (ex.: porta ocupada) sem stack trace ruidoso.
server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\nA porta ${PORT} já está em uso. Encerre o processo que a ocupa ou defina outra porta em PORT (.env).`)
  } else {
    console.error('Falha ao iniciar o servidor:', err)
  }
  process.exit(1)
})

function encerrar(sinal: string): void {
  console.log(`\nRecebido ${sinal}. Encerrando o servidor...`)
  server.close(async () => {
    await prisma.$disconnect().catch(() => {})
    console.log('Servidor encerrado.')
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 5000).unref()
}

process.on('SIGINT', () => encerrar('SIGINT'))
process.on('SIGTERM', () => encerrar('SIGTERM'))
