export function getPaperDisplayTitle(paper) {
  return paper?.titleZh || paper?.title || '';
}

export function getPaperOriginalTitle(paper) {
  if (!paper?.titleZh || !paper?.title || paper.titleZh === paper.title) {
    return '';
  }

  return paper.title;
}
