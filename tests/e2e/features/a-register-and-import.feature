# Spec section 10, scenario A. Tickets cite the steps as A1 to A8, in this order.
# Remove @pending when every step works (epic 4).
@epic-4
Feature: A - Register and import

  @pending
  Scenario: An administrator registers a client and imports its parcels
    # A1
    Given I am signed in as the administrator
    # A2
    When I create the holding "Holding Test"
    # A3
    And I add the company "Companie Test SRL" to the holding "Holding Test"
    # A4
    And I add the RO identifier "RO900000099" to the company "Companie Test SRL"
    # A5
    And I choose the file "demo-ialomita-stereo70.zip" for the RO identifier "RO900000099"
    # A6
    Then the preview shows 4 parcels with their attributes
    # A7
    When I confirm the import
    # A8
    Then the map and the table show the 4 parcels of "Companie Test SRL"

  Scenario: A file without a projection is imported with a warning
    Given I am signed in as the administrator
    When I choose the file "demo-teleorman-fara-prj.zip" for the RO identifier "RO900000005"
    Then the preview warns that Stereo 70 was assumed
    And the preview shows 3 parcels with their attributes
