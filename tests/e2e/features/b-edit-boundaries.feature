# Spec section 10, scenario B. Tickets cite the steps as B1 to B6, in this order.
# Remove @pending when every step works (epic 3).
@pending @epic-3
Feature: B - Edit parcel boundaries

  Scenario: A user edits a boundary and compares it with the imported one
    Given I am signed in as the administrator
    # B1
    When I select the parcel "001"
    # B2
    And I start editing its boundary
    # B3
    And I move one vertex outwards
    # B4
    Then the map shows the original and the edited boundary in different styles
    # B5
    And I see the original area, the edited area and the difference in hectares
    # B6
    When I save the boundary
    Then the parcel keeps the edited boundary after a page reload
    And the original boundary is still available
