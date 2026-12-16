import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SessionContext } from '@/context/SessionContext'
import { createSession } from '@/test/render'
import Login from './login'

const renderLogin = (session = createSession(null)) => {
  render(
    <SessionContext.Provider value={session}>
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    </SessionContext.Provider>
  )
  return session
}

const fillAndSubmit = async (username: string, password: string) => {
  await userEvent.type(screen.getByLabelText('Usuario'), username)
  await userEvent.type(screen.getByLabelText('Contraseña'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))
}

describe('Login', () => {
  it('valida los campos antes de llamar a la API', async () => {
    const session = renderLogin()

    await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(
      await screen.findByText('El usuario es obligatorio.')
    ).toBeInTheDocument()
    expect(session.login).not.toHaveBeenCalled()
  })

  it('guarda la sesión cuando el login es correcto', async () => {
    const response = {
      token: 'jwt',
      data: {
        id: 1,
        username: 'ana',
        surname: 'x',
        email: 'a@b.c',
        blocked: false,
      },
    }
    const session = createSession(null)
    vi.mocked(session.login).mockResolvedValue(response)
    renderLogin(session)

    await fillAndSubmit('ana', 'Secreta123')

    await waitFor(() =>
      expect(session.saveSession).toHaveBeenCalledWith(response)
    )
    expect(session.login).toHaveBeenCalledWith({
      username: 'ana',
      password: 'Secreta123',
    })
  })

  it('muestra el mensaje genérico de la API sin revelar si el usuario existe', async () => {
    const session = createSession(null)
    vi.mocked(session.login).mockRejectedValue(
      new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, {}, {
        status: 401,
        data: { status: 401, message: 'Credenciales inválidas.' },
        statusText: '',
        headers: {},
        config: { headers: new AxiosHeaders() },
      } as AxiosResponse)
    )
    renderLogin(session)

    await fillAndSubmit('nadie', 'Secreta123')

    expect(
      await screen.findByText('Credenciales inválidas.')
    ).toBeInTheDocument()
    expect(session.saveSession).not.toHaveBeenCalled()
  })
})
