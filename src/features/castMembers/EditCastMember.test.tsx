import { fireEvent, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { Route, Routes } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '../../utils/test-utils';
import { baseURL } from '../api/apiSlice';
import { CastMemberEdit } from './EditCastMember';

const data = {
  id: '1',
  name: 'John Doe',
  type: 1,
  deletedAt: null,
  createdAt: '2026-09-27T17:10:33+0000',
  updatedAt: '2026-09-27T17:10:33+0000',
};

export const handlers = [
  http.get(`${baseURL}/cast-members/1`, async () => {
    await delay(150);
    return HttpResponse.json({ data });
  }),
  http.patch(`${baseURL}/cast-members/1`, async () => {
    await delay(150);
    return new HttpResponse(null, { status: 200 });
  }),
];

const server = setupServer(...handlers);

function renderEditPage() {
  window.history.pushState({}, '', '/cast-members/edit/1');
  return renderWithProviders(
    <Routes>
      <Route path="/cast-members/edit/:id" element={<CastMemberEdit />} />
    </Routes>,
  );
}

describe('EditCastMember', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should render correctly', () => {
    const { asFragment } = renderWithProviders(<CastMemberEdit />);
    expect(asFragment()).toMatchSnapshot();
  });

  it('should handle submit', async () => {
    renderEditPage();

    const name = screen.getByTestId('cast-member-name');
    const director = screen.getByLabelText('Director');
    const actor = screen.getByLabelText('Actor');

    await waitFor(() => {
      expect(name).toHaveValue('John Doe');
      expect(director).toBeChecked();
    });

    fireEvent.change(name, { target: { value: 'Updated John Doe' } });
    fireEvent.click(actor);

    await waitFor(() => {
      const submit = screen.getByText('Save');
      expect(submit).toBeInTheDocument();
    });

    const submit = screen.getByText('Save');

    fireEvent.click(submit);

    await waitFor(() => {
      expect(name).toHaveValue('Updated John Doe');
      expect(actor).toBeChecked();
      const text = screen.getByText('Membro atualizado com sucesso!');
      expect(text).toBeInTheDocument();
    });
  });

  it('should handle submit error', async () => {
    server.use(
      http.patch(`${baseURL}/cast-members/1`, async () => {
        await delay(150);
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderEditPage();

    const name = screen.getByTestId('cast-member-name');
    const submit = screen.getByText('Save');

    await waitFor(() => {
      expect(name).toHaveValue('John Doe');
    });

    fireEvent.change(name, { target: { value: 'Updated John Doe' } });
    fireEvent.click(submit);

    expect(
      await screen.findByText('Ocorreu um erro ao atualizar o membro'),
    ).toBeInTheDocument();
  });
});
