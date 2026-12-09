import type { CategoryParams, Result, Results } from '../../types/Category';
import { apiSlice } from '../api/apiSlice';

export interface Category {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

const endpointURL = '/categories';

function parseQueryParams(params: CategoryParams) {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.append('page', params.page.toString());
  }
  if (params.perPage) {
    query.append('per_page', params.perPage.toString());
  }
  if (params.search) {
    query.append('filter', params.search);
  }
  if (params.isActive) {
    query.append('is_active', params.isActive.toString());
  }

  return query.toString();
}

function getCategories({ page = 1, perPage = 10, search = '' }) {
  const params = { page, perPage, search, isActive: true };

  console.log('Current Params for page', params.page);

  return `${endpointURL}?${parseQueryParams(params)}`;
}

function deleteCategoryMutation(category: Category) {
  return {
    url: `${endpointURL}/${category.id}`,
    method: 'DELETE',
  };
}

function createCategoryMutation(category: Category) {
  return {
    url: endpointURL,
    method: 'POST',
    body: category,
  };
}

function updateCategoryMutation(category: Category) {
  return {
    url: `${endpointURL}/${category.id}`,
    method: 'PATCH',
    body: category,
  };
}

function getCategory({ id }: { id: string }) {
  return `${endpointURL}/${id}`;
}

export const categoriesApiSlice = apiSlice.injectEndpoints({
  endpoints: ({ query, mutation }) => ({
    getCategories: query<Results, CategoryParams>({
      query: getCategories,
      providesTags: ['Categories'],
    }),
    getCategory: query<Result, { id: string }>({
      query: getCategory,
      providesTags: ['Categories'],
    }),

    createCategory: mutation<Result, Category>({
      query: createCategoryMutation,
      invalidatesTags: ['Categories'],
    }),
    deleteCategory: mutation<Result, { id: string }>({
      query: deleteCategoryMutation,
      invalidatesTags: ['Categories'],
    }),
    updateCategory: mutation<Result, Category>({
      query: updateCategoryMutation,
      invalidatesTags: ['Categories'],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useDeleteCategoryMutation,
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useGetCategoryQuery,
} = categoriesApiSlice;
