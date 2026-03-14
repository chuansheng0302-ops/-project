export const summarySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['oneLiner', 'abstractZh', 'innovations', 'methodSteps', 'experiments', 'stageDecision', 'fitTags', 'providerComment'],
  properties: {
    oneLiner: { type: 'string' },
    abstractZh: { type: 'string' },
    innovations: { type: 'array', items: { type: 'string' } },
    methodSteps: { type: 'array', items: { type: 'string' } },
    experiments: { type: 'array', items: { type: 'string' } },
    stageDecision: {
      type: 'object',
      additionalProperties: false,
      required: ['label', 'detail'],
      properties: {
        label: { type: 'string' },
        detail: { type: 'string' }
      }
    },
    fitTags: { type: 'array', items: { type: 'string' } },
    providerComment: { type: 'string' }
  }
};

export const comparisonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['highlights', 'providerComment'],
  properties: {
    highlights: { type: 'array', items: { type: 'string' } },
    providerComment: { type: 'string' }
  }
};

export const organizationSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['readingOrder', 'notes', 'tableRows'],
  properties: {
    readingOrder: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'order', 'title', 'reason'],
        properties: {
          id: { type: 'string' },
          order: { type: 'integer' },
          title: { type: 'string' },
          reason: { type: 'string' }
        }
      }
    },
    notes: { type: 'array', items: { type: 'string' } },
    tableRows: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['id', 'year', 'method', 'datasets', 'openSource', 'pros', 'cons'],
        properties: {
          id: { type: 'string' },
          year: { type: 'integer' },
          method: { type: 'string' },
          datasets: { type: 'string' },
          openSource: { type: 'string' },
          pros: { type: 'string' },
          cons: { type: 'string' }
        }
      }
    }
  }
};

export const askSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['answer', 'whyItMatters', 'sourcePointer', 'suggestedNextQuestions', 'relatedTerms'],
  properties: {
    answer: { type: 'string' },
    whyItMatters: { type: 'string' },
    sourcePointer: { type: 'string' },
    suggestedNextQuestions: {
      type: 'array',
      items: { type: 'string' }
    },
    relatedTerms: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['term', 'explanation'],
        properties: {
          term: { type: 'string' },
          explanation: { type: 'string' }
        }
      }
    }
  }
};

export const searchLocalizationSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['papers'],
  properties: {
    papers: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'id',
          'titleZh',
          'oneLinerZh',
          'abstractZh',
          'fieldLineZh',
          'differenceZh',
          'problemZh',
          'methodZh',
          'evidenceZh',
          'coreIdeaZh'
        ],
        properties: {
          id: { type: 'string' },
          titleZh: { type: 'string' },
          oneLinerZh: { type: 'string' },
          abstractZh: { type: 'string' },
          fieldLineZh: { type: 'string' },
          differenceZh: { type: 'string' },
          problemZh: { type: 'string' },
          methodZh: { type: 'string' },
          evidenceZh: { type: 'string' },
          coreIdeaZh: { type: 'string' }
        }
      }
    }
  }
};
