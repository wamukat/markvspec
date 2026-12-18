import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import manual from './manual.json';

export const onRequest = defineRouteMiddleware(({locals}) => {
  const route = locals.starlightRoute;
  // With independent editions, equal paths do not imply translations.
  if (route.entry.id.includes('/')) {
    route.head = route.head.filter(tag => tag.tag !== 'link' || tag.attrs?.rel !== 'alternate');
  }
  route.sidebar = route.sidebar.filter(group => Object.hasOwn(manual, group.label) === (route.locale === 'ja'));
  const pages = route.sidebar.flatMap(group => group.type === 'group' ? group.entries : [group])
    .filter(item => item.type === 'link');
  const i = pages.findIndex(item => item.isCurrent);
  route.pagination = i < 0 ? {} : {prev: pages[i - 1], next: pages[i + 1]};
});
