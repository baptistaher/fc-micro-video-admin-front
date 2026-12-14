import { fireEvent, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '../../utils/test-utils';
import { baseURL } from '../api/apiSlice';
import { CastMemberCreate } from './CreateCastMember';

export const handlers = [
  http.post(`${baseURL}/cast-members`, async () => {
    await delay(150);
    return HttpResponse.json({ message: 'Cast member created successfully' });
  }),
];

const server = setupServer(...handlers);

describe('CreateCastMember', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());
  it('should render correctly', () => {
    const { asFragment } = renderWithProviders(<CastMemberCreate />);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should handle submit', async () => {
    renderWithProviders(<CastMemberCreate />);
    const name = screen.getByTestId('cast-member-name');
    const submit = screen.getByText('Save');

    fireEvent.change(name, { target: { value: 'John Test' } });
    expect(name).toHaveValue('John Test');

    fireEvent.click(submit);

    await waitFor(() => {
      const text = screen.getByText('Cast Member created successfully');
      expect(text).toBeInTheDocument();
    });
  });

  it('should handle submit error', async () => {
    server.use(
      http.post(`${baseURL}/cast-members`, async () => {
        await delay(150);
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<CastMemberCreate />);
    const name = screen.getByTestId('cast-member-name');
    const submit = screen.getByText('Save');

    fireEvent.change(name, { target: { value: 'John Test' } });
    fireEvent.click(submit);

    await waitFor(() => {
      const text = screen.getByText('Cast Member creation failed');
      expect(text).toBeInTheDocument();
    });
  });
});
