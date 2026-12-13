# Spec section 10, scenario D. Tickets cite the steps as D1 to D5, in this order.
# Remove @pending when every step works (epic 1).
@pending @epic-1
Feature: D - Physical blocks

  Scenario: A user inspects a block and then adds the client parcels
    Given I am signed in as the administrator
    And no layer is active on the map
    # D1
    When I activate the physical blocks layer
    # D2
    And I click the block "IL-0001"
    # D3
    Then I see the block id "IL-0001", the locality "Amara" and the county "Ialomița"
    # D4
    When I activate the client parcels layer
    # D5
    Then the map shows physical blocks and client parcels together
