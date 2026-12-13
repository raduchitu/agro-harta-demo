# Spec section 10, scenario F. Tickets cite the steps as F1 to F5, in this order.
# The first scenario belongs to epic 1, the second to epic 3.
Feature: F - Farmer access

  @pending @epic-1
  Scenario: A farmer sees only authorised parcels
    # F1
    Given I am signed in as the farmer "Ion Popescu"
    # F2
    Then the map, the table and the client tree show only the parcels of "Ion Popescu"
    # F5
    And I cannot open the parcel "001" of another client

  @pending @epic-3
  Scenario: A farmer edits an owned parcel
    # F1
    Given I am signed in as the farmer "Ion Popescu"
    # F3
    When I edit the boundary of an owned parcel
    # F4
    And I save the boundary
    Then the parcel keeps the edited boundary after a page reload
