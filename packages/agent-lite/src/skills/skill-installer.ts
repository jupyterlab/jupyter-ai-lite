/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

import { Contents } from '@jupyterlab/services';
import { PathExt } from '@jupyterlab/coreutils';

const REPO_SKILLS_PATH = '.agents/skills';

/**
 * Download the skills of a GitHub repository, read from its `.agents/skills`
 * directory, into a local skills directory.
 *
 * @param contentsManager - The Jupyter contents manager
 * @param repo - The repository, as `owner/name`
 * @param skillsPath - The local skills directory to write the skills to
 * @returns The names of the added skill directories
 */
export async function addSkillsFromGitHub(
  contentsManager: Contents.IManager,
  repo: string,
  skillsPath: string
): Promise<string[]> {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new Error(`Invalid repository "${repo}", expected "owner/name".`);
  }

  const response = await fetch(
    `https://api.github.com/repos/${repo}/git/trees/HEAD:${REPO_SKILLS_PATH}?recursive=1`
  );
  if (!response.ok) {
    throw new Error(
      `Could not list ${REPO_SKILLS_PATH} in ${repo} (HTTP ${response.status}).`
    );
  }
  const { tree } = (await response.json()) as {
    tree: { path: string; type: 'blob' | 'tree' | 'commit' }[];
  };

  const names = tree
    .filter(
      item => item.type === 'blob' && /^[^/]+\/SKILL\.md$/.test(item.path)
    )
    .map(item => item.path.split('/')[0]);
  if (names.length === 0) {
    throw new Error(`No skills found in ${REPO_SKILLS_PATH} of ${repo}.`);
  }
  const items = tree.filter(item => names.includes(item.path.split('/')[0]));

  let currentPath = '';
  for (const segment of skillsPath.split('/').filter(s => s.length > 0)) {
    currentPath = PathExt.join(currentPath, segment);
    await contentsManager.save(currentPath, { type: 'directory' });
  }
  // The tree lists each directory before its content.
  for (const item of items.filter(item => item.type === 'tree')) {
    await contentsManager.save(PathExt.join(skillsPath, item.path), {
      type: 'directory'
    });
  }

  await Promise.all(
    items
      .filter(item => item.type === 'blob')
      .map(async item => {
        const path = item.path.split('/').map(encodeURIComponent).join('/');
        const file = await fetch(
          `https://raw.githubusercontent.com/${repo}/HEAD/${REPO_SKILLS_PATH}/${path}`
        );
        if (!file.ok) {
          throw new Error(
            `Could not download ${item.path} from ${repo} (HTTP ${file.status}).`
          );
        }
        await contentsManager.save(PathExt.join(skillsPath, item.path), {
          type: 'file',
          format: 'text',
          content: await file.text()
        });
      })
  );

  return names;
}
