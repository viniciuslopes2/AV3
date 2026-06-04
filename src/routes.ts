//bolo red velvet é muito bom
import { Router, Request, Response, NextFunction } from 'express'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'

const router = Router()
export const prisma = new PrismaClient()

interface TokenPayload {
  id: number
  usuario: string
  nivelPermissao: string
}

interface AuthRequest extends Request {
  usuario?: TokenPayload
}

interface Medicao {
  rota: string
  metodo: string
  tempoProcessamento: number
  timestamp: number
}

const medicoes: Medicao[] = []

// Rótulo em PT-BR e cor do feed para cada status de aeronave na atividade recente.
const STATUS_AERO_LABEL: Record<string, string> = {
  EM_PRODUCAO: 'Em Produção',
  EM_TESTE: 'Em Teste',
  FINALIZADO: 'Finalizado',
}
const STATUS_AERO_COR: Record<string, string> = {
  EM_PRODUCAO: 'primary',
  EM_TESTE: 'yellow',
  FINALIZADO: 'green',
}

router.use((req: Request, res: Response, next: NextFunction) => {
  const inicio = Date.now()
  res.on('finish', () => {
    if (medicoes.length < 2000) {
      medicoes.push({
        rota: req.path,
        metodo: req.method,
        tempoProcessamento: Date.now() - inicio,
        timestamp: Date.now(),
      })
    }
  })
  next()
})

function autenticar(req: AuthRequest, res: Response, next: NextFunction): void {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    res.status(401).json({ mensagem: 'Token não fornecido.' })
    return
  }
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload
    next()
  } catch {
    res.status(401).json({ mensagem: 'Token inválido.' })
  }
}

function somenteAdmin(req: AuthRequest, res: Response, next: NextFunction): void {
  if (req.usuario?.nivelPermissao !== 'ADMINISTRADOR') {
    res.status(403).json({ mensagem: 'Apenas administradores.' })
    return
  }
  next()
}

function bloquearOperador(req: AuthRequest, res: Response, next: NextFunction): void {
  if (req.usuario?.nivelPermissao === 'OPERADOR') {
    res.status(403).json({ mensagem: 'Operadores não têm permissão para esta ação.' })
    return
  }
  next()
}

router.post('/auth/login', async (req, res) => {
  try {
    const { usuario, senha } = req.body ?? {}
    if (!usuario || !senha) {
      res.status(400).json({ mensagem: 'Informe usuário e senha.' })
      return
    }
    const func = await prisma.funcionario.findUnique({ where: { usuario } })
    if (!func || !(await bcrypt.compare(senha, func.senha))) {
      res.status(401).json({ mensagem: 'Usuário ou senha incorretos.' })
      return
    }
    const token = jwt.sign(
      { id: func.id, usuario: func.usuario, nivelPermissao: func.nivelPermissao },
      process.env.JWT_SECRET as string,
      { expiresIn: '8h' }
    )
    res.json({
      token,
      funcionario: {
        id: func.id,
        nome: func.nome,
        usuario: func.usuario,
        nivelPermissao: func.nivelPermissao,
      },
    })
  } catch {
    res.status(500).json({ mensagem: 'Erro interno do servidor.' })
  }
})

router.get('/atividades', autenticar, async (_req, res) => {
  try {
    const [testes, aeronaves, relatorios, mudancas] = await Promise.all([
      prisma.teste.findMany({
        take: 6,
        orderBy: { realizadoEm: 'desc' },
        include: { aeronave: { select: { codigo: true, modelo: true } } },
      }),
      prisma.aeronave.findMany({
        take: 6,
        orderBy: { criadoEm: 'desc' },
        select: { codigo: true, modelo: true, criadoEm: true },
      }),
      prisma.relatorio.findMany({
        take: 4,
        orderBy: { geradoEm: 'desc' },
        include: { aeronave: { select: { codigo: true, modelo: true } } },
      }),
      prisma.mudancaStatus.findMany({
        take: 6,
        orderBy: { criadoEm: 'desc' },
        include: { aeronave: { select: { codigo: true, modelo: true } } },
      }),
    ])

    const atividades = [
      ...testes.map(t => ({
        titulo: `Teste ${t.tipo} — ${t.resultado === 'APROVADO' ? 'Aprovado' : 'Reprovado'}`,
        meta: `${t.aeronave.codigo} · ${t.aeronave.modelo}`,
        cor: t.resultado === 'APROVADO' ? 'green' : 'red',
        data: t.realizadoEm,
      })),
      ...aeronaves.map(a => ({
        titulo: `Aeronave ${a.codigo} cadastrada`,
        meta: a.modelo,
        cor: 'primary',
        data: a.criadoEm,
      })),
      ...relatorios.map(r => ({
        titulo: `Relatório de entrega gerado`,
        meta: `${r.aeronave.codigo} · ${r.aeronave.modelo} · ${r.cliente}`,
        cor: 'yellow',
        data: r.geradoEm,
      })),
      ...mudancas.map(m => ({
        titulo: `Aeronave ${m.aeronave.codigo} agora em ${STATUS_AERO_LABEL[m.status]}`,
        meta: m.aeronave.modelo,
        cor: STATUS_AERO_COR[m.status],
        data: m.criadoEm,
      })),
    ]

    atividades.sort((a, b) => new Date(String(b.data)).getTime() - new Date(String(a.data)).getTime())
    res.json(atividades.slice(0, 8))
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar atividades.' })
  }
})

router.get('/metricas', autenticar, somenteAdmin, (_req, res) => {
  if (medicoes.length === 0) {
    res.json({ total: 0, mediaMs: 0, minimoMs: 0, maximoMs: 0, medicoes: [] })
    return
  }
  const tempos = medicoes.map(m => m.tempoProcessamento)
  const soma = tempos.reduce((a, b) => a + b, 0)
  res.json({
    total: medicoes.length,
    mediaMs: Math.round(soma / medicoes.length),
    minimoMs: Math.min(...tempos),
    maximoMs: Math.max(...tempos),
    medicoes: medicoes.slice(-100),
  })
})

router.get('/aeronaves', autenticar, async (_req, res) => {
  try {
    const aeronaves = await prisma.aeronave.findMany({
      include: {
        pecas: true,
        etapas: { include: { funcionarios: { include: { funcionario: true } } } },
        testes: true,
      },
      orderBy: { criadoEm: 'desc' },
    })
    res.json(aeronaves)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar aeronaves.' })
  }
})

router.get('/aeronaves/:id', autenticar, async (req, res) => {
  try {
    const aeronave = await prisma.aeronave.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        pecas: true,
        etapas: { include: { funcionarios: { include: { funcionario: true } } } },
        testes: true,
      },
    })
    if (!aeronave) {
      res.status(404).json({ mensagem: 'Aeronave não encontrada.' })
      return
    }
    res.json(aeronave)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar aeronave.' })
  }
})

router.post('/aeronaves', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { codigo, modelo, tipo, capacidade, alcance } = req.body
    if (!codigo || !modelo || !tipo || !capacidade || !alcance) {
      res.status(400).json({ mensagem: 'Todos os campos são obrigatórios.' })
      return
    }
    if (await prisma.aeronave.findUnique({ where: { codigo } })) {
      res.status(409).json({ mensagem: 'Código já cadastrado.' })
      return
    }
    const aeronave = await prisma.aeronave.create({
      data: { codigo, modelo, tipo, capacidade: Number(capacidade), alcance: Number(alcance) },
    })
    res.status(201).json(aeronave)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao cadastrar aeronave.' })
  }
})

router.patch('/aeronaves/:id/status', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { status } = req.body
    if (!['EM_PRODUCAO', 'EM_TESTE', 'FINALIZADO'].includes(status)) {
      res.status(400).json({ mensagem: 'Status inválido.' })
      return
    }
    const aeronave = await prisma.aeronave.update({
      where: { id: Number(req.params.id) },
      data: { status },
    })
    // Registra a mudança para aparecer na atividade recente do dashboard.
    await prisma.mudancaStatus.create({ data: { aeronaveId: aeronave.id, status } })
    res.json(aeronave)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao atualizar status.' })
  }
})

router.delete('/aeronaves/:id', autenticar, bloquearOperador, async (req, res) => {
  try {
    await prisma.aeronave.delete({ where: { id: Number(req.params.id) } })
    res.status(204).send()
  } catch {
    res.status(500).json({ mensagem: 'Erro ao remover aeronave.' })
  }
})

router.get('/aeronaves/:aeronaveId/pecas', autenticar, async (req, res) => {
  try {
    const pecas = await prisma.peca.findMany({
      where: { aeronaveId: Number(req.params.aeronaveId) },
    })
    res.json(pecas)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar peças.' })
  }
})

router.post('/aeronaves/:aeronaveId/pecas', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { nome, tipo, fornecedor, status } = req.body
    if (!nome || !tipo || !fornecedor) {
      res.status(400).json({ mensagem: 'Nome, tipo e fornecedor são obrigatórios.' })
      return
    }
    const peca = await prisma.peca.create({
      data: {
        nome,
        tipo,
        fornecedor,
        status: status ?? 'EM_PRODUCAO',
        aeronaveId: Number(req.params.aeronaveId),
      },
    })
    res.status(201).json(peca)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao adicionar peça.' })
  }
})

router.patch('/aeronaves/:aeronaveId/pecas/:pecaId/status', autenticar, bloquearOperador, async (req, res) => {
  try {
    const peca = await prisma.peca.update({
      where: { id: Number(req.params.pecaId) },
      data: { status: req.body.status },
    })
    res.json(peca)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao atualizar status da peça.' })
  }
})

router.delete('/aeronaves/:aeronaveId/pecas/:pecaId', autenticar, bloquearOperador, async (req, res) => {
  try {
    await prisma.peca.delete({ where: { id: Number(req.params.pecaId) } })
    res.status(204).send()
  } catch {
    res.status(500).json({ mensagem: 'Erro ao remover peça.' })
  }
})

router.get('/aeronaves/:aeronaveId/etapas', autenticar, async (req, res) => {
  try {
    const etapas = await prisma.etapa.findMany({
      where: { aeronaveId: Number(req.params.aeronaveId) },
      include: { funcionarios: { include: { funcionario: true } } },
    })
    res.json(etapas)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar etapas.' })
  }
})

router.post('/aeronaves/:aeronaveId/etapas', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { nome, prazo } = req.body
    if (!nome || !prazo) {
      res.status(400).json({ mensagem: 'Nome e prazo são obrigatórios.' })
      return
    }
    const etapa = await prisma.etapa.create({
      data: { nome, prazo: new Date(prazo), aeronaveId: Number(req.params.aeronaveId) },
      include: { funcionarios: { include: { funcionario: true } } },
    })
    res.status(201).json(etapa)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao criar etapa.' })
  }
})

router.patch('/aeronaves/:aeronaveId/etapas/:etapaId/status', autenticar, bloquearOperador, async (req, res) => {
  try {
    const etapa = await prisma.etapa.findUnique({ where: { id: Number(req.params.etapaId) } })
    if (!etapa) {
      res.status(404).json({ mensagem: 'Etapa não encontrada.' })
      return
    }
    const { status } = req.body
    if (status === 'ANDAMENTO' && etapa.status !== 'PENDENTE') {
      res.status(400).json({ mensagem: 'Só é possível iniciar uma etapa pendente.' })
      return
    }
    if (status === 'CONCLUIDA' && etapa.status !== 'ANDAMENTO') {
      res.status(400).json({ mensagem: 'Só é possível concluir uma etapa em andamento.' })
      return
    }
    const atualizada = await prisma.etapa.update({
      where: { id: etapa.id },
      data: { status },
    })
    res.json(atualizada)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao atualizar status da etapa.' })
  }
})

router.post('/aeronaves/:aeronaveId/etapas/:etapaId/funcionarios', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { funcionarioId } = req.body
    await prisma.etapaFuncionario.upsert({
      where: {
        etapaId_funcionarioId: {
          etapaId: Number(req.params.etapaId),
          funcionarioId: Number(funcionarioId),
        },
      },
      update: {},
      create: {
        etapaId: Number(req.params.etapaId),
        funcionarioId: Number(funcionarioId),
      },
    })
    res.json({ mensagem: 'Funcionário associado.' })
  } catch {
    res.status(500).json({ mensagem: 'Erro ao associar funcionário.' })
  }
})

router.delete('/aeronaves/:aeronaveId/etapas/:etapaId', autenticar, bloquearOperador, async (req, res) => {
  try {
    await prisma.etapa.delete({ where: { id: Number(req.params.etapaId) } })
    res.status(204).send()
  } catch {
    res.status(500).json({ mensagem: 'Erro ao remover etapa.' })
  }
})

router.get('/funcionarios', autenticar, async (_req, res) => {
  try {
    const funcionarios = await prisma.funcionario.findMany({
      select: {
        id: true,
        nome: true,
        usuario: true,
        telefone: true,
        endereco: true,
        nivelPermissao: true,
      },
      orderBy: { nome: 'asc' },
    })
    res.json(funcionarios)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar funcionários.' })
  }
})

router.post('/funcionarios', autenticar, somenteAdmin, async (req, res) => {
  try {
    const { nome, usuario, senha, telefone, endereco, nivelPermissao } = req.body
    if (!nome || !usuario || !senha || !nivelPermissao) {
      res.status(400).json({ mensagem: 'Nome, usuário, senha e nível são obrigatórios.' })
      return
    }
    if (await prisma.funcionario.findUnique({ where: { usuario } })) {
      res.status(409).json({ mensagem: 'Usuário já cadastrado.' })
      return
    }
    const func = await prisma.funcionario.create({
      data: {
        nome,
        usuario,
        senha: await bcrypt.hash(senha, 10),
        telefone: telefone ?? '',
        endereco: endereco ?? '',
        nivelPermissao,
      },
      select: {
        id: true,
        nome: true,
        usuario: true,
        telefone: true,
        endereco: true,
        nivelPermissao: true,
      },
    })
    res.status(201).json(func)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao criar funcionário.' })
  }
})

router.delete('/funcionarios/:id', autenticar, somenteAdmin, async (req, res) => {
  try {
    await prisma.funcionario.delete({ where: { id: Number(req.params.id) } })
    res.status(204).send()
  } catch {
    res.status(500).json({ mensagem: 'Erro ao remover funcionário.' })
  }
})

router.get('/testes', autenticar, async (_req, res) => {
  try {
    const testes = await prisma.teste.findMany({
      include: { aeronave: { select: { codigo: true, modelo: true } } },
      orderBy: { realizadoEm: 'desc' },
    })
    res.json(testes)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar testes.' })
  }
})

router.post('/testes', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { aeronaveId, tipo, resultado } = req.body
    if (!aeronaveId || !tipo || !resultado) {
      res.status(400).json({ mensagem: 'Aeronave, tipo e resultado são obrigatórios.' })
      return
    }
    const teste = await prisma.teste.create({
      data: { tipo, resultado, aeronaveId: Number(aeronaveId) },
      include: { aeronave: { select: { codigo: true, modelo: true } } },
    })
    res.status(201).json(teste)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao registrar teste.' })
  }
})

router.delete('/testes/:id', autenticar, bloquearOperador, async (req, res) => {
  try {
    await prisma.teste.delete({ where: { id: Number(req.params.id) } })
    res.status(204).send()
  } catch {
    res.status(500).json({ mensagem: 'Erro ao remover teste.' })
  }
})

router.get('/relatorios', autenticar, async (_req, res) => {
  try {
    const relatorios = await prisma.relatorio.findMany({
      include: { aeronave: { select: { codigo: true, modelo: true } } },
      orderBy: { geradoEm: 'desc' },
    })
    res.json(relatorios)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao buscar relatórios.' })
  }
})

router.post('/relatorios', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { aeronaveId, cliente, dataEntrega } = req.body
    if (!aeronaveId || !cliente || !dataEntrega) {
      res.status(400).json({ mensagem: 'Aeronave, cliente e data são obrigatórios.' })
      return
    }
    const aeronave = await prisma.aeronave.findUnique({
      where: { id: Number(aeronaveId) },
      include: { pecas: true, etapas: true, testes: true },
    })
    if (!aeronave) {
      res.status(404).json({ mensagem: 'Aeronave não encontrada.' })
      return
    }

    const fmt = (d: Date) => d.toLocaleDateString('pt-BR')

    let conteudo = `==========================================\n`
    conteudo += `  AEROCODE - RELATORIO TECNICO DE ENTREGA\n`
    conteudo += `==========================================\n\n`
    conteudo += `Data de Emissao : ${fmt(new Date())}\n`
    conteudo += `Cliente         : ${cliente}\n`
    conteudo += `Data de Entrega : ${fmt(new Date(dataEntrega))}\n\n`
    conteudo += `[AERONAVE]\n`
    conteudo += `  Codigo     : ${aeronave.codigo}\n`
    conteudo += `  Modelo     : ${aeronave.modelo}\n`
    conteudo += `  Tipo       : ${aeronave.tipo}\n`
    conteudo += `  Capacidade : ${aeronave.capacidade} pax\n`
    conteudo += `  Alcance    : ${aeronave.alcance} km\n\n`
    conteudo += `[PECAS] (${aeronave.pecas.length})\n`
    aeronave.pecas.forEach(p => {
      conteudo += `  - ${p.nome} (${p.tipo}) · ${p.fornecedor} -- ${p.status}\n`
    })
    conteudo += `\n[ETAPAS]\n`
    aeronave.etapas.forEach(e => {
      conteudo += `  - ${e.nome} -- ${e.status} | Prazo: ${fmt(e.prazo)}\n`
    })
    conteudo += `\n[TESTES]\n`
    if (aeronave.testes.length === 0) {
      conteudo += `  Nenhum teste registrado.\n`
    } else {
      aeronave.testes.forEach(t => {
        conteudo += `  - ${t.tipo}: ${t.resultado}\n`
      })
    }
    conteudo += `\n==========================================\n`

    const relatorio = await prisma.relatorio.create({
      data: {
        cliente,
        dataEntrega: new Date(dataEntrega),
        conteudo,
        aeronaveId: Number(aeronaveId),
      },
    })
    res.status(201).json({ ...relatorio, conteudo })
  } catch {
    res.status(500).json({ mensagem: 'Erro ao gerar relatório.' })
  }
})

router.put('/funcionarios/:id', autenticar, somenteAdmin, async (req, res) => {
  try {
    const { nome, telefone, endereco, nivelPermissao, senha } = req.body
    const dados: Record<string, unknown> = { nome, telefone, endereco, nivelPermissao }
    if (senha && senha.trim()) {
      dados.senha = await bcrypt.hash(senha, 10)
    }
    const func = await prisma.funcionario.update({
      where: { id: Number(req.params.id) },
      data: dados,
      select: { id: true, nome: true, usuario: true, telefone: true, endereco: true, nivelPermissao: true },
    })
    res.json(func)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao editar funcionário.' })
  }
})

router.put('/aeronaves/:id', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { modelo, tipo, capacidade, alcance, status } = req.body
    const aeronave = await prisma.aeronave.update({
      where: { id: Number(req.params.id) },
      data: { modelo, tipo, capacidade: Number(capacidade), alcance: Number(alcance), status },
    })
    res.json(aeronave)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao editar aeronave.' })
  }
})

router.put('/aeronaves/:aeronaveId/pecas/:pecaId', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { nome, tipo, fornecedor, status } = req.body
    const peca = await prisma.peca.update({
      where: { id: Number(req.params.pecaId) },
      data: { nome, tipo, fornecedor, status },
    })
    res.json(peca)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao editar peça.' })
  }
})

router.put('/aeronaves/:aeronaveId/etapas/:etapaId', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { nome, prazo } = req.body
    const etapa = await prisma.etapa.update({
      where: { id: Number(req.params.etapaId) },
      data: { nome, prazo: new Date(prazo) },
    })
    res.json(etapa)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao editar etapa.' })
  }
})

router.put('/testes/:id', autenticar, bloquearOperador, async (req, res) => {
  try {
    const { tipo, resultado } = req.body
    const teste = await prisma.teste.update({
      where: { id: Number(req.params.id) },
      data: { tipo, resultado },
      include: { aeronave: { select: { codigo: true, modelo: true } } },
    })
    res.json(teste)
  } catch {
    res.status(500).json({ mensagem: 'Erro ao editar teste.' })
  }
})

export default router
