import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import { renderWithProviders } from '../../utils/test-utils';
import { baseURL } from '../api/apiSlice';
import { CastMemberList } from './ListCastmember';
import { castMemberResponse, castMemberResponsePage2 } from './mocks';

let listRequests: URL[] = [];
let deletedIds: unknown[] = [];

export const handlers = [
  http.get(`${baseURL}/cast-members`, async ({ request }) => {
    const url = new URL(request.url);
    listRequests.push(url);
    await delay(150);

    if (url.searchParams.get('page') === '2') {
      return HttpResponse.json(castMemberResponsePage2);
    }

    return HttpResponse.json(castMemberResponse);
  }),
  http.delete(`${baseURL}/cast-members/:id`, async ({ params }) => {
    deletedIds.push(params.id);
    await delay(150);

    return new HttpResponse(null, { status: 204 });
  }),
];

const server = setupServer(...handlers);

function lastParams() {
  return listRequests.at(-1)?.searchParams;
}

describe('ListCastMember', () => {
  beforeAll(() => server.listen());
  beforeEach(() => {
    listRequests = [];
    deletedIds = [];
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should render correctly', () => {
    const { asFragment } = renderWithProviders(<CastMemberList />);

    expect(asFragment()).toMatchSnapshot();
  });

  it('should render a skeleton on the first load', async () => {
    server.use(
      http.get(`${baseURL}/cast-members`, async () => {
        await delay('infinite');
      }),
    );

    const { container } = renderWithProviders(<CastMemberList />);

    await waitFor(() => {
      expect(
        container.querySelector('.MuiDataGrid-skeletonLoadingOverlay'),
      ).toBeInTheDocument();
    });
  });

  it('should render a progress bar while loading another page', async () => {
    server.use(
      http.get(`${baseURL}/cast-members`, async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') {
          await delay('infinite');
        }
        return HttpResponse.json(castMemberResponse);
      }),
    );

    const { container } = renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');
    expect(container.querySelector('[role="progressbar"]')).toBeNull();

    await userEvent.setup().click(screen.getByLabelText(/next page/i));

    await waitFor(() => {
      expect(
        container.querySelector('[role="progressbar"]'),
      ).toBeInTheDocument();
    });
  });

  it('should render success state', async () => {
    renderWithProviders(<CastMemberList />);

    expect(screen.queryByText('Cast Member 1')).toBeNull();

    expect(await screen.findByText('Cast Member 1')).toBeInTheDocument();
  });

  it('should render error state', async () => {
    server.use(
      http.get(`${baseURL}/cast-members`, async () => {
        await delay(150);
        return HttpResponse.json({ message: 'Error' }, { status: 500 });
      }),
    );

    renderWithProviders(<CastMemberList />);

    expect(await screen.findByText('Error!')).toBeInTheDocument();
  });

  it('should render the New Cast Member link', () => {
    renderWithProviders(<CastMemberList />);

    expect(
      screen.getByRole('link', { name: /new cast member/i }),
    ).toHaveAttribute('href', '/cast-members/create');
  });

  it('should handle page change', async () => {
    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    await userEvent.setup().click(screen.getByLabelText(/next page/i));

    expect(await screen.findByText('Cast Member 11')).toBeInTheDocument();
    expect(lastParams()?.get('page')).toBe('2');
  });

  it('should handle page size change', async () => {
    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    const user = userEvent.setup();
    await user.click(screen.getByRole('combobox', { name: /rows per page/i }));
    await user.click(await screen.findByRole('option', { name: '25' }));

    await waitFor(() => {
      expect(lastParams()?.get('perPage')).toBe('25');
      expect(lastParams()?.get('page')).toBe('1');
    });
  });

  it('should send the search term and reset it when cleared', async () => {
    server.use(
      http.get(`${baseURL}/cast-members`, ({ request }) => {
        const url = new URL(request.url);
        listRequests.push(url);

        return HttpResponse.json(
          url.searchParams.has('search')
            ? castMemberResponsePage2
            : castMemberResponse,
        );
      }),
    );

    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    const input = screen.getByPlaceholderText(/search/i);
    fireEvent.change(input, { target: { value: 'Cast Member 11' } });

    expect(
      await screen.findByText('Cast Member 11', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(lastParams()?.get('search')).toBe('Cast Member 11');

    fireEvent.change(input, { target: { value: '' } });

    // The unfiltered list is cached, so no new request is sent: the original
    // rows coming back is what shows that the search was reset.
    expect(
      await screen.findByText('Cast Member 1', {}, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Cast Member 11')).toBeNull();
  });

  it('should go back to the first page when searching', async () => {
    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    await userEvent.setup().click(screen.getByLabelText(/next page/i));
    await screen.findByText('Cast Member 11');

    fireEvent.change(screen.getByPlaceholderText(/search/i), {
      target: { value: 'Cast Member 1' },
    });

    await waitFor(
      () => {
        expect(lastParams()?.get('search')).toBe('Cast Member 1');
        expect(lastParams()?.get('page')).toBe('1');
      },
      { timeout: 3000 },
    );
  });

  it('should handle delete success', async () => {
    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    const [firstDeleteButton] = screen.getAllByLabelText('delete');
    await userEvent.setup().click(firstDeleteButton);

    expect(
      await screen.findByText('Cast Member deleted successfully'),
    ).toBeInTheDocument();
    expect(deletedIds).toEqual(['1']);
  });

  it('should handle delete error', async () => {
    server.use(
      http.delete(`${baseURL}/cast-members/:id`, async () => {
        await delay(150);
        return new HttpResponse(null, { status: 500 });
      }),
    );

    renderWithProviders(<CastMemberList />);
    await screen.findByText('Cast Member 1');

    const [firstDeleteButton] = screen.getAllByLabelText('delete');
    await userEvent.setup().click(firstDeleteButton);

    expect(
      await screen.findByText('Error deleting Cast Member'),
    ).toBeInTheDocument();
  });
});
