/**
 * Regression Tests for Places Filter
 * Run in browser console or via Playwright
 */

function runTests() {
  const results = [];
  
  function test(name, fn) {
    try {
      fn();
      results.push({ name, status: 'PASS' });
    } catch (e) {
      results.push({ name, status: 'FAIL', error: e.message });
    }
  }
  
  function assert(condition, message) {
    if (!condition) throw new Error(message || 'Assertion failed');
  }

  // Test 1: Scrolling - places-filters should be scrollable
  test('places-filters has overflow-y: auto or scroll', () => {
    const el = document.getElementById('places-filters');
    assert(el, 'places-filters element not found');
    const style = window.getComputedStyle(el);
    const hasOverflow = style.overflowY === 'auto' || style.overflowY === 'scroll';
    assert(hasOverflow, `places-filters overflow-y is "${style.overflowY}", expected auto or scroll`);
  });

  // Test 2: Scrolling - places-filters content should exceed its visible height
  test('places-filters content is taller than container', () => {
    const el = document.getElementById('places-filters');
    assert(el, 'places-filters element not found');
    const scrollHeight = el.scrollHeight;
    const clientHeight = el.clientHeight;
    assert(scrollHeight > clientHeight, 
      `scrollHeight (${scrollHeight}) should be > clientHeight (${clientHeight})`);
  });

  // Test 3: Counts - Shanghai category totals should sum to city total
  test('Shanghai category counts sum to city total', () => {
    // Count visible Shanghai categories
    const shanghaiGroup = document.querySelector('.places-city-group:first-child');
    assert(shanghaiGroup, 'Shanghai city group not found');
    
    const cityCountEl = shanghaiGroup.querySelector('.places-city-count');
    assert(cityCountEl, 'City count element not found');
    const cityTotal = parseInt(cityCountEl.textContent, 10);
    
    const categoryInputs = shanghaiGroup.querySelectorAll('.places-category input');
    let categorySum = 0;
    categoryInputs.forEach(input => {
      const badges = input.closest('.places-category').querySelectorAll('.tier-count');
      badges.forEach(badge => {
        categorySum += parseInt(badge.textContent, 10);
      });
    });
    
    assert(categorySum === cityTotal, 
      `Category sum (${categorySum}) != city total (${cityTotal}) for Shanghai`);
  });

  // Test 4: Counts - All cities should have matching category sums
  test('All cities category counts sum to city totals', () => {
    const cityGroups = document.querySelectorAll('.places-city-group');
    let allMatch = true;
    let errors = [];
    
    cityGroups.forEach(group => {
      const cityName = group.querySelector('.places-city-name').textContent;
      const cityTotal = parseInt(group.querySelector('.places-city-count').textContent, 10);
      
      const categoryInputs = group.querySelectorAll('.places-category input');
      let categorySum = 0;
      categoryInputs.forEach(input => {
        const badges = input.closest('.places-category').querySelectorAll('.tier-count');
        badges.forEach(badge => {
          categorySum += parseInt(badge.textContent, 10);
        });
      });
      
      if (categorySum !== cityTotal) {
        allMatch = false;
        errors.push(`${cityName}: ${categorySum} != ${cityTotal}`);
      }
    });
    
    assert(allMatch, `Count mismatches: ${errors.join('; ')}`);
  });

  // Test 5: No double checkboxes
  test('No visible native checkboxes in places filters', () => {
    const placesFilters = document.getElementById('places-filters');
    assert(placesFilters, 'places-filters not found');
    
    // Check that all checkboxes inside places-filters are visually hidden
    const checkboxes = placesFilters.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => {
      const style = window.getComputedStyle(cb);
      const isHidden = style.opacity === '0' || style.display === 'none' || 
                       style.visibility === 'hidden' || style.position === 'absolute';
      assert(isHidden, `Checkbox ${cb.id || cb.dataset.city || ''} is visible`);
    });
  });

  // Test 6: Categories are first-level only (no " / " in displayed names)
  test('Categories are compressed to first-level only', () => {
    const placesFilters = document.getElementById('places-filters');
    assert(placesFilters, 'places-filters not found');
    
    const categoryNames = placesFilters.querySelectorAll('.places-category-name');
    let hasSecondLevel = false;
    let offenders = [];
    
    categoryNames.forEach(el => {
      const text = el.textContent;
      if (text.includes(' / ')) {
        hasSecondLevel = true;
        offenders.push(text);
      }
    });
    
    assert(!hasSecondLevel, `Found second-level categories: ${offenders.join(', ')}`);
  });

  console.log('\n=== Test Results ===');
  let passCount = 0;
  let failCount = 0;
  results.forEach(r => {
    if (r.status === 'PASS') {
      console.log(`✓ ${r.name}`);
      passCount++;
    } else {
      console.log(`✗ ${r.name}: ${r.error}`);
      failCount++;
    }
  });
  console.log(`\n${passCount} passed, ${failCount} failed`);
  
  return { passCount, failCount, results };
}

// Export for use
if (typeof module !== 'undefined') module.exports = { runTests };
