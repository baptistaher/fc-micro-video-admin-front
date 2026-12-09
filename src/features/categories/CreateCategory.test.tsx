import { fireEvent, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '../../utils/test-utils';
import { baseURL } from '../api/apiSlice';
import { CategoryCreate } from './CreateCategory';

export const handlers = [
  http.post(`${baseURL}/categories`, async () => {
    await delay(150);
    return new HttpResponse(null, { status: 201 });
  }),
];

const server = setupServer(...handlers);

describe('CreateCategory', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should render correctly', () => {
    const { asFragment } = renderWithProviders(<CategoryCreate />);
    expect(asFragment()).toMatchSnapshot();
  });

  it('should handle submit', async () => {
    renderWithProviders(<CategoryCreate />);
    const name = screen.getByTestId('category-name');
    const description = screen.getByTestId('category-description');
    const isActive = screen.getByTestId('is_active');

    const submit = screen.getByText('Save');

    fireEvent.change(name, { target: { value: 'Test Category' } });
    fireEvent.change(description, { target: { value: 'Test Description' } });
    fireEvent.click(isActive);
    fireEvent.click(submit);

    await waitFor(() => {
      const text = screen.getByText('Category created successfully');
      expect(text).toBeInTheDocument();
    });
  });

  it('should handle submit error', async () => {
    server.use(
      http.post(`${baseURL}/categories`, async () => {
        await delay(150);
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<CategoryCreate />);
    const name = screen.getByTestId('category-name');
    const description = screen.getByTestId('category-description');
    const isActive = screen.getByTestId('is_active');
    const submit = screen.getByText('Save');

    fireEvent.change(name, { target: { value: 'Test Category' } });
    fireEvent.change(description, { target: { value: 'Test Description' } });
    fireEvent.click(isActive);
    fireEvent.click(submit);

    await waitFor(() => {
      const text = screen.getByText('Category creation failed');
      expect(text).toBeInTheDocument();
    });
  });
});
