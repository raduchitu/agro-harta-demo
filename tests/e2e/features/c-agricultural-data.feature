# Spec section 10, scenario C. Tickets cite the steps as C1 to C6, in this order.
# Remove @pending when every step works (epic 2).
@pending @epic-2
Feature: C - Agricultural data management

  Scenario: A user records a crop, a treatment and an observation
    Given I am signed in as the company user
    # C1
    When I select the parcel "016"
    # C2
    And I set the current crop to "Rapiță"
    # C3
    And I add the treatment "Fungicid test"
    # C4
    And I add the observation "Observație test"
    # C5
    And I save the changes
    # C6
    Then the parcel details show the crop, the treatment and the observation
    And the parcel table shows the crop "Rapiță" for the parcel "016"
    And the map shows the parcel "016" in the colour of "Rapiță"
