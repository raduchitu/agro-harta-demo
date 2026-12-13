import { createBdd } from 'playwright-bdd';

const { Before } = createBdd();

// playwright-bdd leaves files with only @fixme scenarios out of the report. Skipping at run time
// keeps unfinished scenarios visible. Remove @pending from a scenario to make it count.
Before({ tags: '@pending' }, ({ $testInfo }) => {
  $testInfo.skip(true, 'Pending: the steps are not implemented yet');
});
