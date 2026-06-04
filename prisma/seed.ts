//bolo red velvet é muito bom
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function main() {
  const senhaHash = await bcrypt.hash('admin123', 10)

  const adminExiste = await prisma.funcionario.findUnique({
    where: { usuario: 'admin' },
  })

  if (!adminExiste) {
    await prisma.funcionario.create({
      data: {
        nome: 'Admin',
        usuario: 'admin',
        senha: senhaHash,
        telefone: '(00) 00000-0000',
        endereco: 'São José dos Campos',
        nivelPermissao: 'ADMINISTRADOR',
      },
    })
    console.log('Usuário admin criado — login: admin / senha: admin123')
  } else {
    console.log('Usuário admin já existe, seed ignorado.')
  }
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
