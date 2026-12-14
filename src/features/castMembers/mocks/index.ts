import type { CastMember, Results } from '../../../types/CastMembers';

function createCastMember(id: number): CastMember {
  return {
    id: String(id),
    name: `Cast Member ${id}`,
    type: id % 2 === 0 ? 2 : 1,
    createdAt: '2024-06-01T00:00:00Z',
    updatedAt: '2024-06-01T00:00:00Z',
    deletedAt: null,
  };
}

export const castMemberResponse: Results = {
  data: Array.from({ length: 10 }, (_, index) => createCastMember(index + 1)),
  links: {
    first: 'http://localhost:8000/cast-members?page=1',
    last: 'http://localhost:8000/cast-members?page=2',
    prev: '',
    next: 'http://localhost:8000/cast-members?page=2',
  },
  meta: {
    currentPage: 1,
    from: 1,
    lastPage: 2,
    perPage: 10,
    path: 'http://localhost:8000/cast-members',
    to: 10,
    total: 11,
  },
};

export const castMemberResponsePage2: Results = {
  data: [createCastMember(11)],
  links: {
    first: 'http://localhost:8000/cast-members?page=1',
    last: 'http://localhost:8000/cast-members?page=2',
    prev: 'http://localhost:8000/cast-members?page=1',
    next: '',
  },
  meta: {
    currentPage: 2,
    from: 11,
    lastPage: 2,
    perPage: 10,
    path: 'http://localhost:8000/cast-members',
    to: 11,
    total: 11,
  },
};
