import { fireEvent, screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { Route, Routes } from 'react-router';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { renderWithProviders } from '../../utils/test-utils';
import { baseURL } from '../api/apiSlice';
import { CategoryEdit } from './EditCategory';

const data = {
  id: '1',
  name: 'Category 1',
  description: 'Description 1',
  is_active: true,
  deleted_at: null,
  created_at: '2026-09-27T17:10:33+0000',
  updated_at: '2026-09-27T17:10:33+0000',
};

export const handlers = [
  http.get(`${baseURL}/categories/1`, async () => {
    await delay(150);
    return new HttpResponse(JSON.stringify({ data }), {
      status: 200,
    });
  }),
  http.patch(`${baseURL}/categories/1`, async () => {
    await delay(150);
    return new HttpResponse(null, {
      status: 200,
    });
  }),
];

const server = setupServer(...handlers);

describe('EditCategory', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should render correctly', () => {
    const { asFragment } = renderWithProviders(<CategoryEdit />);
    expect(asFragment()).toMatchSnapshot();
  });

  it('should handle submit', async () => {
    window.history.pushState({}, '', '/categories/edit/1');
    renderWithProviders(
      <Routes>
        <Route path="/categories/edit/:id" element={<CategoryEdit />} />
      </Routes>,
    );
    const name = screen.getByTestId('category-name');
    const description = screen.getByTestId('category-description');
    const isActive = screen.getByTestId('is_active');
    const submit = screen.getByText('Save');

    await waitFor(() => {
      expect(name).toHaveValue('Category 1');
      expect(description).toHaveValue('Description 1');
    });

    fireEvent.change(name, { target: { value: 'Updated Category 1' } });
    fireEvent.change(description, {
      target: { value: 'Updated Description 1' },
    });
    fireEvent.click(isActive);

    fireEvent.click(submit);

    await waitFor(() => {
      expect(name).toHaveValue('Updated Category 1');
      expect(description).toHaveValue('Updated Description 1');
      expect(isActive).not.toBeChecked();
    });

    expect(
      await screen.findByText('Category updated successfully'),
    ).toBeInTheDocument();
  });

  it('should handle submit error', async () => {
    server.use(
      http.patch(`${baseURL}/categories/1`, async () => {
        await delay(150);
        return new HttpResponse(null, {
          status: 500,
        });
      }),
    );

    window.history.pushState({}, '', '/categories/edit/1');
    renderWithProviders(
      <Routes>
        <Route path="/categories/edit/:id" element={<CategoryEdit />} />
      </Routes>,
    );

    const name = screen.getByTestId('category-name');
    const description = screen.getByTestId('category-description');
    const isActive = screen.getByTestId('is_active');
    const submit = screen.getByText('Save');

    await waitFor(() => {
      expect(name).toHaveValue('Category 1');
      expect(description).toHaveValue('Description 1');
    });

    fireEvent.change(name, { target: { value: 'Updated Category 1' } });
    fireEvent.change(description, {
      target: { value: 'Updated Description 1' },
    });
    fireEvent.click(isActive);

    fireEvent.click(submit);

    await waitFor(() => {
      expect(name).toHaveValue('Updated Category 1');
      expect(description).toHaveValue('Updated Description 1');
      expect(isActive).not.toBeChecked();
    });

    expect(
      await screen.findByText('Failed to update category'),
    ).toBeInTheDocument();
  });
});
