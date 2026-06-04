const BASE = '/api'

async function req(method: string, url: string, body?: unknown, token?: string) {
  const res = await fetch(BASE + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error('Não foi possível conectar ao servidor. Verifique se o backend está rodando.')
  })

  // Sessão expirada ou token inválido numa rota autenticada: avisa o app para
  // deslogar, em vez de deixar o usuário preso vendo erros numa sessão morta.
  if (res.status === 401 && token) {
    window.dispatchEvent(new Event('sessao-expirada'))
  }

  if (res.status === 204) return null

  const data = await res.json().catch(() => {
    throw new Error(`Resposta inválida do servidor (HTTP ${res.status}).`)
  })

  if (!res.ok) throw new Error(data?.mensagem ?? `Erro na requisição (HTTP ${res.status}).`)

  return data
}

export const api = {
  login: (usuario: string, senha: string) =>
    req('POST', '/auth/login', { usuario, senha }),

  aeronaves: {
    listar:    (token: string)                             => req('GET',    '/aeronaves',       undefined, token),
    obter:     (token: string, id: number)                 => req('GET',    `/aeronaves/${id}`, undefined, token),
    criar:     (token: string, dados: unknown)             => req('POST',   '/aeronaves',       dados,     token),
    atualizar: (token: string, id: number, dados: unknown) => req('PUT',    `/aeronaves/${id}`, dados,     token),
    atualizarStatus: (token: string, id: number, status: string) =>
      req('PATCH', `/aeronaves/${id}/status`, { status }, token),
    deletar:   (token: string, id: number)                 => req('DELETE', `/aeronaves/${id}`, undefined, token),
  },

  pecas: {
    criar:     (token: string, aeronaveId: number, dados: unknown) =>
      req('POST',   `/aeronaves/${aeronaveId}/pecas`,           dados,     token),
    atualizar: (token: string, aeronaveId: number, pecaId: number, dados: unknown) =>
      req('PUT',    `/aeronaves/${aeronaveId}/pecas/${pecaId}`,  dados,     token),
    deletar:   (token: string, aeronaveId: number, pecaId: number) =>
      req('DELETE', `/aeronaves/${aeronaveId}/pecas/${pecaId}`,  undefined, token),
  },

  etapas: {
    criar:     (token: string, aeronaveId: number, dados: unknown) =>
      req('POST',  `/aeronaves/${aeronaveId}/etapas`,                   dados,    token),
    atualizar: (token: string, aeronaveId: number, etapaId: number, dados: unknown) =>
      req('PUT',   `/aeronaves/${aeronaveId}/etapas/${etapaId}`,        dados,    token),
    atualizarStatus: (token: string, aeronaveId: number, etapaId: number, status: string) =>
      req('PATCH', `/aeronaves/${aeronaveId}/etapas/${etapaId}/status`, { status }, token),
    associarFuncionario: (token: string, aeronaveId: number, etapaId: number, funcionarioId: number) =>
      req('POST',  `/aeronaves/${aeronaveId}/etapas/${etapaId}/funcionarios`, { funcionarioId }, token),
    deletar:   (token: string, aeronaveId: number, etapaId: number) =>
      req('DELETE', `/aeronaves/${aeronaveId}/etapas/${etapaId}`,       undefined, token),
  },

  funcionarios: {
    listar:    (token: string)                              => req('GET',    '/funcionarios',       undefined, token),
    criar:     (token: string, dados: unknown)              => req('POST',   '/funcionarios',       dados,     token),
    atualizar: (token: string, id: number, dados: unknown)  => req('PUT',    `/funcionarios/${id}`, dados,     token),
    deletar:   (token: string, id: number)                  => req('DELETE', `/funcionarios/${id}`, undefined, token),
  },

  testes: {
    listar:    (token: string)                             => req('GET',    '/testes',       undefined, token),
    criar:     (token: string, dados: unknown)             => req('POST',   '/testes',       dados,     token),
    atualizar: (token: string, id: number, dados: unknown) => req('PUT',    `/testes/${id}`, dados,     token),
    deletar:   (token: string, id: number)                 => req('DELETE', `/testes/${id}`, undefined, token),
  },

  relatorios: {
    gerar: (token: string, dados: unknown) => req('POST', '/relatorios', dados, token),
  },

  atividades: {
    listar: (token: string) => req('GET', '/atividades', undefined, token),
  },

  metricas: {
    obter: (token: string) => req('GET', '/metricas', undefined, token),
  },
}
