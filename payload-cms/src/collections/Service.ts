
import type { CollectionConfig } from 'payload'
import {
  rebuildAfterServiceChange,
  rebuildAfterServiceDelete,
  rememberDeletedService,
  rememberPublishedService,
} from './servicesRebuild'

export const Services: CollectionConfig = {
  slug: 'services',

  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status'],
    enableListViewSelectAPI: true,
  },

  access: {
    read: ({ req }) => {
      if (req.user) return true

      return {
        _status: {
          equals: 'published',
        },
      }
    },
  },

  versions: {
    drafts: true,
  },

  hooks: {
    beforeChange: [rememberPublishedService],
    afterChange: [rebuildAfterServiceChange],
    beforeDelete: [rememberDeletedService],
    afterDelete: [rebuildAfterServiceDelete],
  },

  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
    },
    {
      name: 'shortDescription',
      type: 'textarea',
    },
    {
      name: 'featuredImageUrl',
      type: 'text',
      label: 'Featured Image URL',
    },
    {
      name: 'heroHeading',
      type: 'text',
    },
    {
      name: 'heroDescription',
      type: 'textarea',
    },
    {
      name: 'content',
      type: 'richText',
    },
    {
      name: 'benefits',
      type: 'array',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'description',
          type: 'textarea',
        },
      ],
    },
    {
      name: 'seoTitle',
      type: 'text',
    },
    {
      name: 'seoDescription',
      type: 'textarea',
    },
  ],
}
